import logging

from settings import LOG_LEVEL, PROJECT_NAME

logging.basicConfig(
    level=LOG_LEVEL,
    format="%(asctime)s %(levelname)s [%(name)s] %(message)s",
)

log = logging.getLogger(PROJECT_NAME)
