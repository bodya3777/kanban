import jwt

from kanban.core.settings import get_settings

JWT_ALGORITHM = "HS256"


def decode_access_token(token: str) -> int:
    payload = jwt.decode(token, get_settings().jwt_secret, algorithms=[JWT_ALGORITHM])
    return int(payload["sub"])
