use std::path::Path;

use argon2::Argon2;
use chacha20poly1305::aead::{Aead, KeyInit};
use chacha20poly1305::{XChaCha20Poly1305, XNonce};
use mochi_core::DomainError;
use rand::RngCore;
use uuid::Uuid;

use crate::pool::MochiDb;

const MAGIC_HEADER: &[u8; 5] = b"MCHV1";
const SALT_LEN: usize = 16;
const NONCE_LEN: usize = 24;

/// Derive a 32-byte key from a passphrase and 16-byte salt via Argon2id.
fn derive_key(passphrase: &str, salt: &[u8]) -> Result<[u8; 32], DomainError> {
    if passphrase.len() < 4 {
        return Err(DomainError::Validation(
            "Vault passphrase must be at least 4 characters".into(),
        ));
    }
    let mut key = [0u8; 32];
    Argon2::default()
        .hash_password_into(passphrase.as_bytes(), salt, &mut key)
        .map_err(|e| DomainError::Security(format!("Key derivation failed: {e}")))?;
    Ok(key)
}

/// Export an online consistent SQLite snapshot encrypted into a `.mochi-vault` file.
pub async fn export_encrypted_vault(
    db: &MochiDb,
    output_path: &Path,
    passphrase: &str,
) -> Result<(), DomainError> {
    let temp_dir = std::env::temp_dir();
    let temp_snap = temp_dir.join(format!("mochi_snap_{}.db", Uuid::now_v7()));
    db.create_online_snapshot(&temp_snap).await?;

    let raw_bytes = tokio::fs::read(&temp_snap)
        .await
        .map_err(|e| DomainError::Io(e.to_string()))?;
    let _ = tokio::fs::remove_file(&temp_snap).await;

    let pass = passphrase.to_string();
    let encrypted = tokio::task::spawn_blocking(move || encrypt_bytes(&raw_bytes, &pass))
        .await
        .map_err(|e| DomainError::Internal(e.to_string()))??;

    if let Some(parent) = output_path.parent() {
        tokio::fs::create_dir_all(parent)
            .await
            .map_err(|e| DomainError::Io(e.to_string()))?;
    }
    tokio::fs::write(output_path, encrypted)
        .await
        .map_err(|e| DomainError::Io(e.to_string()))?;

    Ok(())
}

/// Decrypt a `.mochi-vault` archive, verify SQLite header magic, and write to `target_db_path`.
pub async fn import_encrypted_vault(
    vault_path: &Path,
    passphrase: &str,
    target_db_path: &Path,
) -> Result<(), DomainError> {
    let payload = tokio::fs::read(vault_path)
        .await
        .map_err(|e| DomainError::Io(e.to_string()))?;
    let pass = passphrase.to_string();
    let decrypted = tokio::task::spawn_blocking(move || decrypt_bytes(&payload, &pass))
        .await
        .map_err(|e| DomainError::Internal(e.to_string()))??;

    if !decrypted.starts_with(b"SQLite format 3\0") {
        return Err(DomainError::Security(
            "Decrypted payload is not a valid SQLite database".into(),
        ));
    }

    if let Some(parent) = target_db_path.parent() {
        tokio::fs::create_dir_all(parent)
            .await
            .map_err(|e| DomainError::Io(e.to_string()))?;
    }
    tokio::fs::write(target_db_path, decrypted)
        .await
        .map_err(|e| DomainError::Io(e.to_string()))?;
    Ok(())
}

pub fn encrypt_bytes(plain: &[u8], passphrase: &str) -> Result<Vec<u8>, DomainError> {
    let mut salt = [0u8; SALT_LEN];
    let mut nonce_bytes = [0u8; NONCE_LEN];
    rand::thread_rng().fill_bytes(&mut salt);
    rand::thread_rng().fill_bytes(&mut nonce_bytes);

    let key = derive_key(passphrase, &salt)?;
    let cipher = XChaCha20Poly1305::new_from_slice(&key)
        .map_err(|e| DomainError::Security(e.to_string()))?;
    let nonce = XNonce::from_slice(&nonce_bytes);
    let ciphertext = cipher
        .encrypt(nonce, plain)
        .map_err(|e| DomainError::Security(format!("Encryption failed: {e}")))?;

    let mut out = Vec::with_capacity(MAGIC_HEADER.len() + SALT_LEN + NONCE_LEN + ciphertext.len());
    out.extend_from_slice(MAGIC_HEADER);
    out.extend_from_slice(&salt);
    out.extend_from_slice(&nonce_bytes);
    out.extend_from_slice(&ciphertext);
    Ok(out)
}

pub fn decrypt_bytes(blob: &[u8], passphrase: &str) -> Result<Vec<u8>, DomainError> {
    let min_len = MAGIC_HEADER.len() + SALT_LEN + NONCE_LEN + 16;
    if blob.len() < min_len || &blob[..MAGIC_HEADER.len()] != MAGIC_HEADER {
        return Err(DomainError::Security("Invalid .mochi-vault file format".into()));
    }
    let salt_start = MAGIC_HEADER.len();
    let nonce_start = salt_start + SALT_LEN;
    let cipher_start = nonce_start + NONCE_LEN;

    let salt = &blob[salt_start..nonce_start];
    let nonce_bytes = &blob[nonce_start..cipher_start];
    let ciphertext = &blob[cipher_start..];

    let key = derive_key(passphrase, salt)?;
    let cipher = XChaCha20Poly1305::new_from_slice(&key)
        .map_err(|e| DomainError::Security(e.to_string()))?;
    let nonce = XNonce::from_slice(nonce_bytes);
    cipher
        .decrypt(nonce, ciphertext)
        .map_err(|_| DomainError::Security("Wrong passphrase or corrupted vault".into()))
}
