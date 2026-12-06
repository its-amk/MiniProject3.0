"""Entry point.

    python run.py            # start API on http://localhost:5000
    python run.py seed       # create tables + seed data (no-op if already seeded)
    python run.py reset      # DROP all tables, recreate and seed
"""
import sys
from app import create_app
from app.seed import seed

app = create_app()

if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "serve"
    with app.app_context():
        if cmd in ("seed", "reset"):
            print("Seeded." if seed(reset=cmd == "reset") else "Database already contains data.")
            sys.exit(0)
        seed()  # first run convenience
    app.run(host="0.0.0.0", port=5000, debug=False)
