from orders import place_order
from auth import login


def main():
    session = login("alice", "pass123")
    if session:
        place_order(session, "item_001", quantity=2)


main()
