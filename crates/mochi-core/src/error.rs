use serde::Serialize;
use specta::Type;
use thiserror::Error;

#[derive(Debug, Error, Serialize, Type)]
#[serde(tag = "kind", content = "message")]
pub enum DomainError {
    #[error("Not found: {0}")]
    NotFound(String),

    #[error("Invalid input: {0}")]
    Validation(String),

    #[error("Database error: {0}")]
    Database(String),

    #[error("Insufficient focus coins: need {0}")]
    InsufficientCoins(String),

    #[error("IO error: {0}")]
    Io(String),

    #[error("Security / Vault error: {0}")]
    Security(String),

    #[error("Audio error: {0}")]
    Audio(String),

    #[error("Wallpaper host error: {0}")]
    Wallpaper(String),

    #[error("Internal error: {0}")]
    Internal(String),
}
