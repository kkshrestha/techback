import { Sequelize } from "sequelize";

const sequelize = new Sequelize('jayaramdb', 'root', 'solution', {
  host: 'localhost',
  dialect: 'mysql',
  logging: false,
});

export default sequelize;