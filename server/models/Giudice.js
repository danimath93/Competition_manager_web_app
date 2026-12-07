const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const JUDGE_LEVELS = ['I', 'II', 'III'];

const Giudice = sequelize.define(
  'Giudice',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    nome: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notEmpty: true,
      },
    },
    cognome: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notEmpty: true,
      },
    },
    livello: {
      type: DataTypes.ENUM(...JUDGE_LEVELS),
      allowNull: false,
    },
    nazione: {
      type: DataTypes.STRING,
      allowNull: true,
      defaultValue: 'Italia',
    },
    regione: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    clubId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'clubs',
        key: 'id',
      },
    },
  },
  {
    tableName: 'giudici',
    timestamps: true,
  }
);

Giudice.JUDGE_LEVELS = JUDGE_LEVELS;

module.exports = Giudice;
