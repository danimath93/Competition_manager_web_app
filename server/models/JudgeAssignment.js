const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

// C: chief, J: judge, M: mixed (judge o table), R: reserve, T: table
const JUDGE_ROLES = ['C', 'J', 'M', 'R', 'T'];

const JudgeAssignment = sequelize.define(
  'JudgeAssignment',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    judgingPanelId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'judging_panels',
        key: 'id',
      },
      field: 'judging_panel_id',
    },
    judgeId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'giudici',
        key: 'id',
      },
      field: 'judge_id',
    },
    role: {
      type: DataTypes.ENUM(...JUDGE_ROLES),
      allowNull: false,
    },
  },
  {
    tableName: 'judge_assignments',
    timestamps: false,
  }
);

JudgeAssignment.JUDGE_ROLES = JUDGE_ROLES;

module.exports = JudgeAssignment;
