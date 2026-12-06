-- =====================================================================
-- Local Traditional Skill Development, Tourism & Employment Portal
-- MySQL 8 schema (generated from app/models.py by scripts/make_schema.py)
-- Usage:  mysql -u root -p < database/schema.sql
-- =====================================================================
CREATE DATABASE IF NOT EXISTS heritage_portal CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE heritage_portal;
SET FOREIGN_KEY_CHECKS = 0;

-- skill_categories
DROP TABLE IF EXISTS `skill_categories`;
CREATE TABLE skill_categories (
	name VARCHAR(100) NOT NULL, 
	slug VARCHAR(100) NOT NULL, 
	description VARCHAR(300), 
	id INTEGER NOT NULL AUTO_INCREMENT, 
	created_at DATETIME NOT NULL, 
	updated_at DATETIME NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (name), 
	UNIQUE (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- states
DROP TABLE IF EXISTS `states`;
CREATE TABLE states (
	slug VARCHAR(80) NOT NULL, 
	name VARCHAR(100) NOT NULL, 
	kind ENUM('state','ut') NOT NULL, 
	capital VARCHAR(100), 
	capital_note VARCHAR(255), 
	capital_region_id INTEGER, 
	accent VARCHAR(20), 
	language VARCHAR(120), 
	quote VARCHAR(400), 
	quote_en VARCHAR(400), 
	quote_by VARCHAR(200), 
	heritage_image_url VARCHAR(500), 
	heritage_image_credit VARCHAR(300), 
	id INTEGER NOT NULL AUTO_INCREMENT, 
	created_at DATETIME NOT NULL, 
	updated_at DATETIME NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (slug), 
	UNIQUE (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- regions
DROP TABLE IF EXISTS `regions`;
CREATE TABLE regions (
	slug VARCHAR(120) NOT NULL, 
	state_id INTEGER, 
	is_capital BOOL NOT NULL, 
	featured BOOL NOT NULL, 
	name VARCHAR(100) NOT NULL, 
	district VARCHAR(100) NOT NULL, 
	state VARCHAR(100) NOT NULL, 
	tagline VARCHAR(255), 
	description TEXT, 
	accent VARCHAR(20), 
	id INTEGER NOT NULL AUTO_INCREMENT, 
	created_at DATETIME NOT NULL, 
	updated_at DATETIME NOT NULL, 
	verification_status ENUM('verified','pending','demo','inactive') NOT NULL, 
	source_name VARCHAR(255), 
	source_url VARCHAR(500), 
	last_verified DATE, 
	PRIMARY KEY (id), 
	UNIQUE (slug), 
	FOREIGN KEY(state_id) REFERENCES states (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE INDEX ix_regions_is_capital ON regions (is_capital);
CREATE INDEX ix_regions_verification_status ON regions (verification_status);
CREATE INDEX ix_regions_state_id ON regions (state_id);

-- district_products
DROP TABLE IF EXISTS `district_products`;
CREATE TABLE district_products (
	region_id INTEGER NOT NULL, 
	name VARCHAR(200) NOT NULL, 
	category VARCHAR(60) NOT NULL, 
	kind VARCHAR(20) NOT NULL, 
	basis VARCHAR(10) NOT NULL, 
	basis_note VARCHAR(200), 
	id INTEGER NOT NULL AUTO_INCREMENT, 
	created_at DATETIME NOT NULL, 
	updated_at DATETIME NOT NULL, 
	verification_status ENUM('verified','pending','demo','inactive') NOT NULL, 
	source_name VARCHAR(255), 
	source_url VARCHAR(500), 
	last_verified DATE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(region_id) REFERENCES regions (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE INDEX ix_district_products_verification_status ON district_products (verification_status);
CREATE INDEX ix_district_products_kind ON district_products (kind);
CREATE INDEX ix_district_products_region_id ON district_products (region_id);
CREATE INDEX ix_district_products_name ON district_products (name);

-- tourism_destinations
DROP TABLE IF EXISTS `tourism_destinations`;
CREATE TABLE tourism_destinations (
	region_id INTEGER NOT NULL, 
	name VARCHAR(150) NOT NULL, 
	slug VARCHAR(150) NOT NULL, 
	kind VARCHAR(60), 
	location VARCHAR(200), 
	summary VARCHAR(300), 
	description TEXT, 
	significance TEXT, 
	visitor_info TEXT, 
	image_url VARCHAR(500), 
	motif VARCHAR(30), 
	id INTEGER NOT NULL AUTO_INCREMENT, 
	created_at DATETIME NOT NULL, 
	updated_at DATETIME NOT NULL, 
	verification_status ENUM('verified','pending','demo','inactive') NOT NULL, 
	source_name VARCHAR(255), 
	source_url VARCHAR(500), 
	last_verified DATE, 
	deleted_at DATETIME, 
	PRIMARY KEY (id), 
	FOREIGN KEY(region_id) REFERENCES regions (id), 
	UNIQUE (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE INDEX ix_tourism_destinations_name ON tourism_destinations (name);
CREATE INDEX ix_tourism_destinations_verification_status ON tourism_destinations (verification_status);
CREATE INDEX ix_tourism_destinations_region_id ON tourism_destinations (region_id);

-- users
DROP TABLE IF EXISTS `users`;
CREATE TABLE users (
	name VARCHAR(120) NOT NULL, 
	email VARCHAR(190) NOT NULL, 
	password_hash VARCHAR(255) NOT NULL, 
	`role` ENUM('learner','artisan','employer','admin') NOT NULL, 
	region_id INTEGER, 
	is_active BOOL NOT NULL, 
	last_login DATETIME, 
	id INTEGER NOT NULL AUTO_INCREMENT, 
	created_at DATETIME NOT NULL, 
	updated_at DATETIME NOT NULL, 
	deleted_at DATETIME, 
	PRIMARY KEY (id), 
	FOREIGN KEY(region_id) REFERENCES regions (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE INDEX ix_users_role ON users (`role`);
CREATE UNIQUE INDEX ix_users_email ON users (email);

-- admin_verifications
DROP TABLE IF EXISTS `admin_verifications`;
CREATE TABLE admin_verifications (
	admin_id INTEGER NOT NULL, 
	entity_type VARCHAR(40) NOT NULL, 
	entity_id INTEGER NOT NULL, 
	action ENUM('verified','rejected','deactivated','restored','marked_demo') NOT NULL, 
	notes VARCHAR(500), 
	id INTEGER NOT NULL AUTO_INCREMENT, 
	created_at DATETIME NOT NULL, 
	updated_at DATETIME NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(admin_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- artisan_profiles
DROP TABLE IF EXISTS `artisan_profiles`;
CREATE TABLE artisan_profiles (
	user_id INTEGER, 
	display_name VARCHAR(150) NOT NULL, 
	region_id INTEGER NOT NULL, 
	locality VARCHAR(150), 
	experience_years INTEGER, 
	biography TEXT, 
	languages VARCHAR(200), 
	photo_url VARCHAR(500), 
	contact_phone VARCHAR(20), 
	contact_email VARCHAR(190), 
	show_contact BOOL NOT NULL, 
	available_for_training BOOL NOT NULL, 
	availability_note VARCHAR(255), 
	id INTEGER NOT NULL AUTO_INCREMENT, 
	created_at DATETIME NOT NULL, 
	updated_at DATETIME NOT NULL, 
	verification_status ENUM('verified','pending','demo','inactive') NOT NULL, 
	source_name VARCHAR(255), 
	source_url VARCHAR(500), 
	last_verified DATE, 
	PRIMARY KEY (id), 
	UNIQUE (user_id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE, 
	FOREIGN KEY(region_id) REFERENCES regions (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE INDEX ix_artisan_profiles_verification_status ON artisan_profiles (verification_status);
CREATE INDEX ix_artisan_profiles_display_name ON artisan_profiles (display_name);
CREATE INDEX ix_artisan_profiles_region_id ON artisan_profiles (region_id);

-- audit_logs
DROP TABLE IF EXISTS `audit_logs`;
CREATE TABLE audit_logs (
	id INTEGER NOT NULL AUTO_INCREMENT, 
	user_id INTEGER, 
	action VARCHAR(80) NOT NULL, 
	entity_type VARCHAR(40), 
	entity_id INTEGER, 
	details VARCHAR(500), 
	ip_address VARCHAR(45), 
	created_at DATETIME NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE INDEX ix_audit_logs_created_at ON audit_logs (created_at);

-- employer_profiles
DROP TABLE IF EXISTS `employer_profiles`;
CREATE TABLE employer_profiles (
	user_id INTEGER, 
	org_name VARCHAR(200) NOT NULL, 
	org_type ENUM('craft','tourism','training','other'), 
	region_id INTEGER, 
	description TEXT, 
	website VARCHAR(300), 
	id INTEGER NOT NULL AUTO_INCREMENT, 
	created_at DATETIME NOT NULL, 
	updated_at DATETIME NOT NULL, 
	verification_status ENUM('verified','pending','demo','inactive') NOT NULL, 
	source_name VARCHAR(255), 
	source_url VARCHAR(500), 
	last_verified DATE, 
	PRIMARY KEY (id), 
	UNIQUE (user_id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE, 
	FOREIGN KEY(region_id) REFERENCES regions (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE INDEX ix_employer_profiles_verification_status ON employer_profiles (verification_status);

-- learner_profiles
DROP TABLE IF EXISTS `learner_profiles`;
CREATE TABLE learner_profiles (
	user_id INTEGER NOT NULL, 
	phone VARCHAR(20), 
	bio TEXT, 
	experience_level ENUM('beginner','intermediate','advanced'), 
	preferred_location VARCHAR(120), 
	interests VARCHAR(500), 
	portfolio TEXT, 
	id INTEGER NOT NULL AUTO_INCREMENT, 
	created_at DATETIME NOT NULL, 
	updated_at DATETIME NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (user_id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- notifications
DROP TABLE IF EXISTS `notifications`;
CREATE TABLE notifications (
	user_id INTEGER NOT NULL, 
	title VARCHAR(200) NOT NULL, 
	body VARCHAR(500), 
	link VARCHAR(300), 
	is_read BOOL NOT NULL, 
	id INTEGER NOT NULL AUTO_INCREMENT, 
	created_at DATETIME NOT NULL, 
	updated_at DATETIME NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE INDEX ix_notifications_user_id ON notifications (user_id);

-- reports
DROP TABLE IF EXISTS `reports`;
CREATE TABLE reports (
	reporter_id INTEGER, 
	entity_type VARCHAR(40) NOT NULL, 
	entity_id INTEGER NOT NULL, 
	reason VARCHAR(500) NOT NULL, 
	status ENUM('open','resolved','dismissed'), 
	resolved_by INTEGER, 
	id INTEGER NOT NULL AUTO_INCREMENT, 
	created_at DATETIME NOT NULL, 
	updated_at DATETIME NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(reporter_id) REFERENCES users (id), 
	FOREIGN KEY(resolved_by) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE INDEX ix_reports_status ON reports (status);

-- reviews
DROP TABLE IF EXISTS `reviews`;
CREATE TABLE reviews (
	user_id INTEGER NOT NULL, 
	target_type VARCHAR(30) NOT NULL, 
	target_id INTEGER NOT NULL, 
	rating SMALLINT, 
	comment TEXT, 
	status ENUM('visible','hidden'), 
	id INTEGER NOT NULL AUTO_INCREMENT, 
	created_at DATETIME NOT NULL, 
	updated_at DATETIME NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE INDEX ix_review_target ON reviews (target_type, target_id);

-- saved_listings
DROP TABLE IF EXISTS `saved_listings`;
CREATE TABLE saved_listings (
	user_id INTEGER NOT NULL, 
	listing_type ENUM('skill','artisan','training','apprenticeship','job','destination') NOT NULL, 
	listing_id INTEGER NOT NULL, 
	id INTEGER NOT NULL AUTO_INCREMENT, 
	created_at DATETIME NOT NULL, 
	updated_at DATETIME NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT uq_saved UNIQUE (user_id, listing_type, listing_id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE INDEX ix_saved_listings_user_id ON saved_listings (user_id);

-- traditional_skills
DROP TABLE IF EXISTS `traditional_skills`;
CREATE TABLE traditional_skills (
	name VARCHAR(150) NOT NULL, 
	slug VARCHAR(150) NOT NULL, 
	region_id INTEGER NOT NULL, 
	category_id INTEGER NOT NULL, 
	summary VARCHAR(300), 
	description TEXT, 
	history TEXT, 
	tools_materials TEXT, 
	techniques TEXT, 
	image_url VARCHAR(500), 
	motif VARCHAR(30), 
	gi_status VARCHAR(200), 
	created_by INTEGER, 
	id INTEGER NOT NULL AUTO_INCREMENT, 
	created_at DATETIME NOT NULL, 
	updated_at DATETIME NOT NULL, 
	verification_status ENUM('verified','pending','demo','inactive') NOT NULL, 
	source_name VARCHAR(255), 
	source_url VARCHAR(500), 
	last_verified DATE, 
	deleted_at DATETIME, 
	PRIMARY KEY (id), 
	UNIQUE (slug), 
	FOREIGN KEY(region_id) REFERENCES regions (id), 
	FOREIGN KEY(category_id) REFERENCES skill_categories (id), 
	FOREIGN KEY(created_by) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE INDEX ix_traditional_skills_region_id ON traditional_skills (region_id);
CREATE INDEX ix_traditional_skills_name ON traditional_skills (name);
CREATE INDEX ix_traditional_skills_category_id ON traditional_skills (category_id);
CREATE INDEX ix_traditional_skills_verification_status ON traditional_skills (verification_status);

-- apprenticeships
DROP TABLE IF EXISTS `apprenticeships`;
CREATE TABLE apprenticeships (
	artisan_id INTEGER, 
	employer_id INTEGER, 
	skill_id INTEGER NOT NULL, 
	region_id INTEGER NOT NULL, 
	title VARCHAR(200) NOT NULL, 
	description TEXT, 
	duration VARCHAR(80), 
	stipend VARCHAR(120), 
	location VARCHAR(200), 
	seats INTEGER, 
	eligibility VARCHAR(300), 
	deadline DATE, 
	id INTEGER NOT NULL AUTO_INCREMENT, 
	created_at DATETIME NOT NULL, 
	updated_at DATETIME NOT NULL, 
	verification_status ENUM('verified','pending','demo','inactive') NOT NULL, 
	source_name VARCHAR(255), 
	source_url VARCHAR(500), 
	last_verified DATE, 
	deleted_at DATETIME, 
	PRIMARY KEY (id), 
	FOREIGN KEY(artisan_id) REFERENCES artisan_profiles (id), 
	FOREIGN KEY(employer_id) REFERENCES employer_profiles (id), 
	FOREIGN KEY(skill_id) REFERENCES traditional_skills (id), 
	FOREIGN KEY(region_id) REFERENCES regions (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE INDEX ix_apprenticeships_region_id ON apprenticeships (region_id);
CREATE INDEX ix_apprenticeships_skill_id ON apprenticeships (skill_id);
CREATE INDEX ix_apprenticeships_verification_status ON apprenticeships (verification_status);

-- artisan_portfolios
DROP TABLE IF EXISTS `artisan_portfolios`;
CREATE TABLE artisan_portfolios (
	artisan_id INTEGER NOT NULL, 
	title VARCHAR(150) NOT NULL, 
	description VARCHAR(500), 
	image_url VARCHAR(500), 
	id INTEGER NOT NULL AUTO_INCREMENT, 
	created_at DATETIME NOT NULL, 
	updated_at DATETIME NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(artisan_id) REFERENCES artisan_profiles (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- artisan_skills
DROP TABLE IF EXISTS `artisan_skills`;
CREATE TABLE artisan_skills (
	artisan_id INTEGER NOT NULL, 
	skill_id INTEGER NOT NULL, 
	proficiency VARCHAR(40), 
	PRIMARY KEY (artisan_id, skill_id), 
	FOREIGN KEY(artisan_id) REFERENCES artisan_profiles (id) ON DELETE CASCADE, 
	FOREIGN KEY(skill_id) REFERENCES traditional_skills (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- destination_skills
DROP TABLE IF EXISTS `destination_skills`;
CREATE TABLE destination_skills (
	destination_id INTEGER NOT NULL, 
	skill_id INTEGER NOT NULL, 
	PRIMARY KEY (destination_id, skill_id), 
	FOREIGN KEY(destination_id) REFERENCES tourism_destinations (id) ON DELETE CASCADE, 
	FOREIGN KEY(skill_id) REFERENCES traditional_skills (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- job_listings
DROP TABLE IF EXISTS `job_listings`;
CREATE TABLE job_listings (
	employer_id INTEGER NOT NULL, 
	region_id INTEGER NOT NULL, 
	skill_id INTEGER, 
	category ENUM('craft','artisan_assistant','workshop','handloom','tourism','hospitality') NOT NULL, 
	title VARCHAR(200) NOT NULL, 
	description TEXT, 
	required_skills VARCHAR(400), 
	experience_required VARCHAR(120), 
	compensation VARCHAR(120), 
	location VARCHAR(200), 
	deadline DATE, 
	application_method VARCHAR(300), 
	id INTEGER NOT NULL AUTO_INCREMENT, 
	created_at DATETIME NOT NULL, 
	updated_at DATETIME NOT NULL, 
	verification_status ENUM('verified','pending','demo','inactive') NOT NULL, 
	source_name VARCHAR(255), 
	source_url VARCHAR(500), 
	last_verified DATE, 
	deleted_at DATETIME, 
	PRIMARY KEY (id), 
	FOREIGN KEY(employer_id) REFERENCES employer_profiles (id), 
	FOREIGN KEY(region_id) REFERENCES regions (id), 
	FOREIGN KEY(skill_id) REFERENCES traditional_skills (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE INDEX ix_job_listings_verification_status ON job_listings (verification_status);
CREATE INDEX ix_job_listings_employer_id ON job_listings (employer_id);
CREATE INDEX ix_job_listings_title ON job_listings (title);
CREATE INDEX ix_job_listings_category ON job_listings (category);
CREATE INDEX ix_job_listings_region_id ON job_listings (region_id);

-- tourism_services
DROP TABLE IF EXISTS `tourism_services`;
CREATE TABLE tourism_services (
	destination_id INTEGER, 
	region_id INTEGER NOT NULL, 
	employer_id INTEGER, 
	name VARCHAR(200) NOT NULL, 
	service_type ENUM('guide','homestay','food','transport','craft_experience','retail','other') NOT NULL, 
	description TEXT, 
	id INTEGER NOT NULL AUTO_INCREMENT, 
	created_at DATETIME NOT NULL, 
	updated_at DATETIME NOT NULL, 
	verification_status ENUM('verified','pending','demo','inactive') NOT NULL, 
	source_name VARCHAR(255), 
	source_url VARCHAR(500), 
	last_verified DATE, 
	deleted_at DATETIME, 
	PRIMARY KEY (id), 
	FOREIGN KEY(destination_id) REFERENCES tourism_destinations (id), 
	FOREIGN KEY(region_id) REFERENCES regions (id), 
	FOREIGN KEY(employer_id) REFERENCES employer_profiles (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE INDEX ix_tourism_services_destination_id ON tourism_services (destination_id);
CREATE INDEX ix_tourism_services_verification_status ON tourism_services (verification_status);

-- training_programs
DROP TABLE IF EXISTS `training_programs`;
CREATE TABLE training_programs (
	artisan_id INTEGER, 
	skill_id INTEGER NOT NULL, 
	region_id INTEGER NOT NULL, 
	title VARCHAR(200) NOT NULL, 
	description TEXT, 
	duration VARCHAR(80), 
	fee NUMERIC(10, 2), 
	location VARCHAR(200), 
	seats INTEGER, 
	eligibility VARCHAR(300), 
	deadline DATE, 
	mode ENUM('in_person','online','hybrid'), 
	id INTEGER NOT NULL AUTO_INCREMENT, 
	created_at DATETIME NOT NULL, 
	updated_at DATETIME NOT NULL, 
	verification_status ENUM('verified','pending','demo','inactive') NOT NULL, 
	source_name VARCHAR(255), 
	source_url VARCHAR(500), 
	last_verified DATE, 
	deleted_at DATETIME, 
	PRIMARY KEY (id), 
	FOREIGN KEY(artisan_id) REFERENCES artisan_profiles (id), 
	FOREIGN KEY(skill_id) REFERENCES traditional_skills (id), 
	FOREIGN KEY(region_id) REFERENCES regions (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE INDEX ix_training_programs_artisan_id ON training_programs (artisan_id);
CREATE INDEX ix_training_programs_verification_status ON training_programs (verification_status);
CREATE INDEX ix_training_programs_region_id ON training_programs (region_id);
CREATE INDEX ix_training_programs_skill_id ON training_programs (skill_id);

-- apprenticeship_applications
DROP TABLE IF EXISTS `apprenticeship_applications`;
CREATE TABLE apprenticeship_applications (
	apprenticeship_id INTEGER NOT NULL, 
	learner_id INTEGER NOT NULL, 
	id INTEGER NOT NULL AUTO_INCREMENT, 
	created_at DATETIME NOT NULL, 
	updated_at DATETIME NOT NULL, 
	message TEXT, 
	status ENUM('submitted','under_review','accepted','rejected','completed','withdrawn') NOT NULL, 
	reviewer_note VARCHAR(500), 
	PRIMARY KEY (id), 
	CONSTRAINT uq_appr_app UNIQUE (apprenticeship_id, learner_id), 
	FOREIGN KEY(apprenticeship_id) REFERENCES apprenticeships (id) ON DELETE CASCADE, 
	FOREIGN KEY(learner_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE INDEX ix_apprenticeship_applications_learner_id ON apprenticeship_applications (learner_id);
CREATE INDEX ix_apprenticeship_applications_status ON apprenticeship_applications (status);

-- job_applications
DROP TABLE IF EXISTS `job_applications`;
CREATE TABLE job_applications (
	job_id INTEGER NOT NULL, 
	learner_id INTEGER NOT NULL, 
	id INTEGER NOT NULL AUTO_INCREMENT, 
	created_at DATETIME NOT NULL, 
	updated_at DATETIME NOT NULL, 
	message TEXT, 
	status ENUM('submitted','under_review','accepted','rejected','completed','withdrawn') NOT NULL, 
	reviewer_note VARCHAR(500), 
	PRIMARY KEY (id), 
	CONSTRAINT uq_job_app UNIQUE (job_id, learner_id), 
	FOREIGN KEY(job_id) REFERENCES job_listings (id) ON DELETE CASCADE, 
	FOREIGN KEY(learner_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE INDEX ix_job_applications_status ON job_applications (status);
CREATE INDEX ix_job_applications_learner_id ON job_applications (learner_id);

-- training_applications
DROP TABLE IF EXISTS `training_applications`;
CREATE TABLE training_applications (
	program_id INTEGER NOT NULL, 
	learner_id INTEGER NOT NULL, 
	id INTEGER NOT NULL AUTO_INCREMENT, 
	created_at DATETIME NOT NULL, 
	updated_at DATETIME NOT NULL, 
	message TEXT, 
	status ENUM('submitted','under_review','accepted','rejected','completed','withdrawn') NOT NULL, 
	reviewer_note VARCHAR(500), 
	PRIMARY KEY (id), 
	CONSTRAINT uq_training_app UNIQUE (program_id, learner_id), 
	FOREIGN KEY(program_id) REFERENCES training_programs (id) ON DELETE CASCADE, 
	FOREIGN KEY(learner_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE INDEX ix_training_applications_learner_id ON training_applications (learner_id);
CREATE INDEX ix_training_applications_status ON training_applications (status);

-- circular reference: a state points at its capital district
ALTER TABLE states ADD CONSTRAINT fk_state_capital FOREIGN KEY (capital_region_id) REFERENCES regions (id);

SET FOREIGN_KEY_CHECKS = 1;
-- Seed data: run `python run.py reset` after pointing DATABASE_URL at this database.