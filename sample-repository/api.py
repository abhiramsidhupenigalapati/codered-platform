from auth import login, logout
from database import get_user, list_users
from session import get_session_user, is_valid_session


def handle_login_request(username, password):
    """HTTP-layer handler: validates and processes a login request."""
    session_id = login(username, password)
    if session_id:
        return {"status": "ok", "session_id": session_id}
    return {"status": "error", "message": "Invalid credentials"}


def handle_logout_request(session_id):
    """HTTP-layer handler: logs out a session."""
    if not is_valid_session(session_id):
        return {"status": "error", "message": "Invalid session"}
    logout(session_id)
    return {"status": "ok"}


def handle_profile_request(session_id):
    """Returns the profile for a logged-in session."""
    username = get_session_user(session_id)
    if not username:
        return {"status": "error", "message": "Not authenticated"}
    user = get_user(username)
    return {"status": "ok", "user": user}


def handle_list_users_request(session_id):
    """Admin endpoint: lists all users."""
    username = get_session_user(session_id)
    if not username:
        return {"status": "error", "message": "Not authenticated"}
    return {"status": "ok", "users": list_users()}
