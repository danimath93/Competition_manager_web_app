const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const JudgingPanel = sequelize.define(
  'JudgingPanel',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    competitionId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'competizioni',
        key: 'id',
      },
      field: 'competition_id',
    },
    competitionTypeId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'config_tipo_competizioni',
        key: 'id',
      },
      field: 'competition_type_id',
    },
    number: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
  },
  {
    tableName: 'judging_panels',
    timestamps: false,
  }
);

module.exports = JudgingPanel;
