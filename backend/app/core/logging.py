import logging
import sys


def configure_logging(level: int = logging.INFO) -> None:
    """
    Configure the application logger.

    Called once on app startup from app.main. Sets up a
    StreamHandler on the root logger with a format string
    that includes timestamp, level, logger name, and message.
    Idempotent: if handlers are already configured, nothing
    is done.
    """
    root = logging.getLogger()

    # Avoid double-configuring if called multiple times
    # (e.g. on reload).
    if root.handlers:
        return

    root.setLevel(level)

    handler = logging.StreamHandler(sys.stdout)
    handler.setLevel(level)

    formatter = logging.Formatter(
        "%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S",
    )
    handler.setFormatter(formatter)

    root.addHandler(handler)