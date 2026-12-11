from database import check_user
from session import create_session


def login(username, password):
    """Authenticates a user and creates a session on success."""
    if check_user(username, password):
        session_id = create_session(username)
        print(f"Login successful. Session: {session_id}")
        return session_id
    else:
        print("Invalid credentials")
        return None


def logout(session_id):
    """Invalidates a session."""
    from session import destroy_session
    destroy_session(session_id)
    print("Logged out")
