from session import get_session_user
from database import get_user


def process_payment(session_id, amount):
    username = get_session_user(session_id)
    if not username:
        print("Invalid session for payment")
        return False

    if not validate_amount(amount):
        print("Invalid payment amount")
        return False

    result = charge_account(username, amount)
    if result:
        log_transaction(username, amount)
    return result


def validate_amount(amount):
    return isinstance(amount, (int, float)) and amount > 0


def charge_account(username, amount):
    print(f"Charging {username} for ${amount}")
    return True


def log_transaction(username, amount):
    print(f"Transaction logged: {username} paid ${amount}")


def refund_payment(username, amount):
    if not validate_amount(amount):
        return False
    print(f"Refunding ${amount} to {username}")
    log_transaction(username, -amount)
    return True
