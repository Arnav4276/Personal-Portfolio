"""Email delivery for portfolio contact submissions."""

from __future__ import annotations

import smtplib
import ssl
from email.message import EmailMessage

from backend.config import Settings
from backend.database import ContactMessage


class ContactEmailConfigurationError(RuntimeError):
    """Raised when required SMTP settings are missing."""


def send_contact_email(message: ContactMessage, config: Settings) -> None:
    """Send a contact submission and fail unless the recipient accepts it."""
    if not all(
        (
            config.smtp_host,
            config.smtp_username,
            config.smtp_password,
            config.smtp_from_email,
            config.contact_to_email,
        )
    ):
        raise ContactEmailConfigurationError(
            "SMTP_HOST, SMTP_USERNAME, and SMTP_PASSWORD must be configured."
        )
    if config.smtp_host.lower() == "smtp.gmail.com" and len(config.smtp_password) != 16:
        raise ContactEmailConfigurationError(
            "Gmail App Password must contain exactly 16 characters; spaces are removed automatically."
        )

    email = EmailMessage()
    email["Subject"] = f"Portfolio contact: {message.subject}"
    email["From"] = config.smtp_from_email
    email["To"] = config.contact_to_email
    email["Reply-To"] = message.email
    email.set_content(
        f"Name: {message.name}\n"
        f"Email: {message.email}\n"
        f"Topic: {message.subject}\n"
        f"Reference: {message.reference_id}\n\n"
        f"{message.message}"
    )

    with smtplib.SMTP(config.smtp_host, config.smtp_port, timeout=15) as server:
        server.starttls(context=ssl.create_default_context())
        server.login(config.smtp_username, config.smtp_password)
        refused = server.send_message(email)
        if refused:
            raise smtplib.SMTPRecipientsRefused(refused)
