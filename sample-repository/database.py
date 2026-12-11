USERS = {
    "ujwal": "1234",
    "admin": "admin123",
}


def check_user(username, password):
    """Validates credentials against the user store."""
    return USERS.get(username) == password


def get_user(username):
    """Retrieves user record by username."""
    if username in USERS:
        return {"username": username, "role": "user"}
    return None


def list_users():
    """Returns all registered usernames."""
    return list(USERS.keys())
