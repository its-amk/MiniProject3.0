"""Regenerate database/schema.sql (MySQL 8) from the SQLAlchemy models.  Usage: python scripts/make_schema.py"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from sqlalchemy.schema import CreateTable, CreateIndex
from sqlalchemy.dialects import mysql
from app import create_app
from app.extensions import db

app = create_app()
out = ["-- =====================================================================",
       "-- Local Traditional Skill Development, Tourism & Employment Portal",
       "-- MySQL 8 schema (generated from app/models.py by scripts/make_schema.py)",
       "-- Usage:  mysql -u root -p < database/schema.sql",
       "-- =====================================================================",
       "CREATE DATABASE IF NOT EXISTS heritage_portal CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;",
       "USE heritage_portal;", "SET FOREIGN_KEY_CHECKS = 0;", ""]
with app.app_context():
    d = mysql.dialect()
    for t in db.metadata.sorted_tables:
        out += [f"-- {t.name}", f"DROP TABLE IF EXISTS `{t.name}`;",
                str(CreateTable(t).compile(dialect=d)).strip() + " ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;"]
        out += [str(CreateIndex(i).compile(dialect=d)).strip() + ";" for i in t.indexes] + [""]
out += ["-- circular reference: a state points at its capital district",
        "ALTER TABLE states ADD CONSTRAINT fk_state_capital FOREIGN KEY (capital_region_id) REFERENCES regions (id);", ""]
out += ["SET FOREIGN_KEY_CHECKS = 1;", "-- Seed data: run `python run.py reset` after pointing DATABASE_URL at this database."]
open(os.path.join(os.path.dirname(__file__), "..", "database", "schema.sql"), "w").write("\n".join(out))
print(len(db.metadata.sorted_tables), "tables")
