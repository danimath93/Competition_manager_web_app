const sequelize = require('../config/database');

// Importa tutti i modelli
const Club = require('./Club');
const Atleta = require('./Atleta');
const Giudice = require('./Giudice');
const AgeGroupConfiguration = require('./AgeGroupConfiguration');
const JudgingPanel = require('./JudgingPanel');
const Competizione = require('./Competizione');
const Categoria = require('./Categoria');
const IscrizioneAtleta = require('./IscrizioneAtleta');
const IscrizioneClub = require('./IscrizioneClub');
const UtentiLogin = require('./UtentiLogin');
const ConfigTipoCompetizione = require('./ConfigTipoCompetizione');
const ConfigTipoCategoria = require('./ConfigTipoCategoria');
const ConfigEsperienza = require('./ConfigEsperienza');
const SvolgimentoCategoria = require('./SvolgimentoCategoria');
const CertificatoMedico = require('./CertificatoMedico');
const DettaglioIscrizioneAtleta = require('./DettaglioIscrizioneAtleta');
const Documento = require('./Documento');
const ConfigTipoCosti = require('./ConfigTipoCosti');
const ConfigNomiQuyen = require('./ConfigNomiQuyen');
const JudgeAssignment = require('./JudgeAssignment');

// Definisci le associazioni

// Club -> Atleti (One-to-Many)
Club.hasMany(Atleta, {
  foreignKey: 'clubId',
  as: 'atleti',
  onDelete: 'RESTRICT',
});
Atleta.belongsTo(Club, {
  foreignKey: 'clubId',
  as: 'club',
});

// Club -> Giudici (One-to-Many)
Club.hasMany(Giudice, {
  foreignKey: 'clubId',
  as: 'giudici',
  onDelete: 'RESTRICT',
});
Giudice.belongsTo(Club, {
  foreignKey: 'clubId',
  as: 'club',
});

// Club -> Competizioni organizzate (One-to-Many)
Club.hasMany(Competizione, {
  foreignKey: 'organizzatoreClubId',
  as: 'competizioniOrganizzate',
  onDelete: 'SET NULL',
});
Competizione.belongsTo(Club, {
  foreignKey: 'organizzatoreClubId',
  as: 'organizzatore',
});

// Competizione -> Categorie (One-to-Many)
Competizione.hasMany(Categoria, {
  foreignKey: 'competizioneId',
  as: 'categorie',
  onDelete: 'CASCADE',
});
Categoria.belongsTo(Competizione, {
  foreignKey: 'competizioneId',
  as: 'competizione',
});

// Atleta -> Categorie (Many-to-Many attraverso IscrizioneAtleta)
Atleta.belongsToMany(Categoria, {
  through: IscrizioneAtleta,
  foreignKey: 'atletaId',
  otherKey: 'categoriaId',
  as: 'categorie',
});
Categoria.belongsToMany(Atleta, {
  through: IscrizioneAtleta,
  foreignKey: 'categoriaId',
  otherKey: 'atletaId',
  as: 'atleti',
});

// User Table -> Categoria (One-to-Many)
UtentiLogin.hasMany(Categoria, {
  foreignKey: 'tableUserId',
  as: 'categorie',
  onDelete: 'SET NULL',
});
Categoria.belongsTo(UtentiLogin, {
  foreignKey: 'tableUserId',
  as: 'tableUser',
});

// Associazioni dirette per IscrizioneAtleta
IscrizioneAtleta.belongsTo(Atleta, {
  foreignKey: 'atletaId',
  as: 'atleta',
});
IscrizioneAtleta.belongsTo(Categoria, {
  foreignKey: 'categoriaId',
  as: 'categoria',
});

// Aggiunta associazione per Competizione
IscrizioneAtleta.belongsTo(Competizione, {
  foreignKey: 'competizioneId',
  as: 'competizione',
  onDelete: 'CASCADE',
});
Competizione.hasMany(IscrizioneAtleta, {
  foreignKey: 'competizioneId',
  as: 'iscrizioni',
});
IscrizioneAtleta.belongsTo(ConfigTipoCategoria, {
  foreignKey: 'tipoCategoriaId',
  as: 'tipoCategoria',
});
ConfigTipoCategoria.hasMany(IscrizioneAtleta, {
  foreignKey: 'tipoCategoriaId',
  as: 'iscrizioni',
});

// IscrizioneAtleta -> ConfigEsperienza
IscrizioneAtleta.belongsTo(ConfigEsperienza, {
  foreignKey: 'idConfigEsperienza',
  as: 'esperienza',
});
ConfigEsperienza.hasMany(IscrizioneAtleta, {
  foreignKey: 'idConfigEsperienza',
  as: 'iscrizioni',
});

Atleta.hasMany(IscrizioneAtleta, {
  foreignKey: 'atletaId',
  as: 'iscrizioni',
});
Categoria.hasMany(IscrizioneAtleta, {
  foreignKey: 'categoriaId',
  as: 'iscrizioni',
  onDelete: 'SET NULL',
});

// ConfigTipoCompetizione -> ConfigTipoCategoria (One-to-Many)
ConfigTipoCompetizione.hasMany(ConfigTipoCategoria, {
  foreignKey: 'tipoCompetizioneId',
  as: 'tipiCategoria',
  onDelete: 'CASCADE',
});
ConfigTipoCategoria.belongsTo(ConfigTipoCompetizione, {
  foreignKey: 'tipoCompetizioneId',
  as: 'tipoCompetizione',
});

// ConfigTipoCategoria -> Categoria (One-to-Many)
ConfigTipoCategoria.hasMany(Categoria, {
  foreignKey: 'tipoCategoriaId',
  as: 'categorie',
  onDelete: 'RESTRICT',
});
Categoria.belongsTo(ConfigTipoCategoria, {
  foreignKey: 'tipoCategoriaId',
  as: 'tipoCategoria',
});

// ConfigTipoCategoria -> ConfigNomiQuyen (One-to-Many)
ConfigTipoCategoria.hasMany(ConfigNomiQuyen, {
  foreignKey: 'tipoCategoriaId',
  as: 'nomiQuyen',
  onDelete: 'CASCADE',
});
ConfigNomiQuyen.belongsTo(ConfigTipoCategoria, {
  foreignKey: 'tipoCategoriaId',
  as: 'tipoCategoria',
});

// Atleta -> CertificatoMedico (One-to-One)
Atleta.hasOne(CertificatoMedico, {
  foreignKey: 'certificatoId',
  as: 'certificato',
  onDelete: 'CASCADE',
});
CertificatoMedico.belongsTo(Atleta, {
  foreignKey: 'certificatoId',
  as: 'atleta',
});

// Club -> Competizioni (Many-to-Many attraverso IscrizioneClub)
Club.belongsToMany(Competizione, {
  through: IscrizioneClub,
  foreignKey: 'clubId',
  otherKey: 'competizioneId',
  as: 'competizioniIscritte',
});
Competizione.belongsToMany(Club, {
  through: IscrizioneClub,
  foreignKey: 'competizioneId',
  otherKey: 'clubId',
  as: 'clubsIscritti',
});

// Associazioni dirette per IscrizioneClub
IscrizioneClub.belongsTo(Club, {
  foreignKey: 'clubId',
  as: 'club',
});
IscrizioneClub.belongsTo(Competizione, {
  foreignKey: 'competizioneId',
  as: 'competizione',
});

Club.hasMany(IscrizioneClub, {
  foreignKey: 'clubId',
  as: 'iscrizioniCompetizioni',
});
Competizione.hasMany(IscrizioneClub, {
  foreignKey: 'competizioneId',
  as: 'iscrizioniClub',
});

// Associazioni per DettaglioIscrizioneAtleta
DettaglioIscrizioneAtleta.belongsTo(Atleta, {
  foreignKey: 'atletaId',
  as: 'atleta',
});
Atleta.hasMany(DettaglioIscrizioneAtleta, {
  foreignKey: 'atletaId',
  as: 'dettagliIscrizione',
});

// Club -> Documento (One-to-One per logo)
Club.belongsTo(Documento, {
  foreignKey: 'logoId',
  as: 'logoDocumento',
  constraints: false,
});
Documento.hasOne(Club, {
  foreignKey: 'logoId',
  as: 'clubLogo',
  constraints: false,
});

// Competizione -> Documenti (One-to-One per ciascun tipo di file)
Competizione.belongsTo(Documento, {
  foreignKey: 'circolareGaraId',
  as: 'circolareGaraDocumento',
  constraints: false,
});
Documento.hasOne(Competizione, {
  foreignKey: 'circolareGaraId',
  as: 'competizioneCircolare',
  constraints: false,
});

Competizione.belongsTo(Documento, {
  foreignKey: 'locandinaId',
  as: 'locandinaDocumento',
  constraints: false,
});
Documento.hasOne(Competizione, {
  foreignKey: 'locandinaId',
  as: 'competizioneLocandina',
  constraints: false,
});

Competizione.belongsTo(Documento, {
  foreignKey: 'fileExtra1Id',
  as: 'fileExtra1Documento',
  constraints: false,
});
Documento.hasOne(Competizione, {
  foreignKey: 'fileExtra1Id',
  as: 'competizioneFileExtra1',
  constraints: false,
});

Competizione.belongsTo(Documento, {
  foreignKey: 'fileExtra2Id',
  as: 'fileExtra2Documento',
  constraints: false,
});
Documento.hasOne(Competizione, {
  foreignKey: 'fileExtra2Id',
  as: 'competizioneFileExtra2',
  constraints: false,
});

// IscrizioneClub -> Documento (One-to-One per conferma presidente)
IscrizioneClub.belongsTo(Documento, {
  foreignKey: 'confermaPresidenteId',
  as: 'confermaPresidenteDocumento',
  constraints: false,
});
Documento.hasOne(IscrizioneClub, {
  foreignKey: 'confermaPresidenteId',
  as: 'iscrizioneClub',
  constraints: false,
});

// IscrizioneClub -> Documento (One-to-One per bonifico)
IscrizioneClub.belongsTo(Documento, {
  foreignKey: 'bonificoId',
  as: 'bonificoDocumento',
  constraints: false,
});
Documento.hasOne(IscrizioneClub, {
  foreignKey: 'bonificoId',
  as: 'iscrizioneClubBonifico',
  constraints: false,
});

// Club -> AgeGroupConfiguration (One-to-Many)
Club.hasMany(AgeGroupConfiguration, {
  foreignKey: 'clubId',
  as: 'ageGroupConfigurations',
  onDelete: 'CASCADE',
});
AgeGroupConfiguration.belongsTo(Club, {
  foreignKey: 'clubId',
  as: 'club',
});

// AgeGroupConfiguration -> Competizione (One-to-Many): configurazione di origine della copia salvata in competizione
AgeGroupConfiguration.hasMany(Competizione, {
  foreignKey: 'ageGroupConfigurationId',
  as: 'competizioni',
  onDelete: 'SET NULL',
});
Competizione.belongsTo(AgeGroupConfiguration, {
  foreignKey: 'ageGroupConfigurationId',
  as: 'ageGroupConfiguration',
});

// Competizione -> JudgingPanel (One-to-Many)
Competizione.hasMany(JudgingPanel, {
  foreignKey: 'competitionId',
  as: 'judgingPanels',
  onDelete: 'CASCADE',
});
JudgingPanel.belongsTo(Competizione, {
  foreignKey: 'competitionId',
  as: 'competition',
});

// ConfigTipoCompetizione -> JudgingPanel (One-to-Many)
ConfigTipoCompetizione.hasMany(JudgingPanel, {
  foreignKey: 'competitionTypeId',
  as: 'judgingPanels',
  onDelete: 'RESTRICT',
});
JudgingPanel.belongsTo(ConfigTipoCompetizione, {
  foreignKey: 'competitionTypeId',
  as: 'competitionType',
});

// JudgingPanel -> JudgeAssignment (One-to-Many)
JudgingPanel.hasMany(JudgeAssignment, {
  foreignKey: 'judgingPanelId',
  as: 'assignments',
  onDelete: 'CASCADE',
});
JudgeAssignment.belongsTo(JudgingPanel, {
  foreignKey: 'judgingPanelId',
  as: 'judgingPanel',
});

// Giudice -> JudgeAssignment (One-to-Many): eliminando un giudice il suo posto resta vuoto
Giudice.hasMany(JudgeAssignment, {
  foreignKey: 'judgeId',
  as: 'assignments',
  onDelete: 'CASCADE',
});
JudgeAssignment.belongsTo(Giudice, {
  foreignKey: 'judgeId',
  as: 'judge',
});

// JudgingPanel -> Categoria (One-to-Many): una commissione con categorie assegnate non è eliminabile
JudgingPanel.hasMany(Categoria, {
  foreignKey: 'judgingPanelId',
  as: 'categories',
  onDelete: 'RESTRICT',
});
Categoria.belongsTo(JudgingPanel, {
  foreignKey: 'judgingPanelId',
  as: 'judgingPanel',
});

// Esporta tutti i modelli e la connessione
module.exports = {
  sequelize,
  Club,
  Atleta,
  Giudice,
  Competizione,
  Categoria,
  IscrizioneAtleta,
  IscrizioneClub,
  UtentiLogin,
  ConfigTipoCompetizione,
  ConfigTipoCategoria,
  ConfigEsperienza,
  SvolgimentoCategoria,
  CertificatoMedico,
  DettaglioIscrizioneAtleta,
  Documento,
  ConfigTipoCosti,
  ConfigNomiQuyen,
  AgeGroupConfiguration,
  JudgingPanel,
  JudgeAssignment,
};
