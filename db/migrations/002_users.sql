CREATE TABLE IF NOT EXISTS users(
  id varchar(32) PRIMARY KEY,
  name varchar(200) NOT NULL,
  email varchar(200) UNIQUE NOT NULL,
  password varchar(128) NOT NULL,
  phone varchar(20) UNIQUE NOT NULL,
  role varchar(32) NOT NULL CHECK(role IN ('system_admin','tenant_admin'))
);
