/**
 * Fonte única das opções do cadastro. O front recebe estas listas por
 * GET /api/vehicles/catalog, e o anúncio usa o `mlId` de cada opcional.
 */
export const FEATURE_GROUPS = [
  {
    label: 'Segurança',
    features: [
      { key: 'absBrakes', label: 'Freios ABS', mlId: 'HAS_ABS_BRAKES' },
      {
        key: 'passengerAirbag',
        label: 'Airbag do passageiro',
        mlId: 'HAS_PASSENGER_AIRBAG',
      },
      {
        key: 'curtainAirbag',
        label: 'Airbag de cortina',
        mlId: 'HAS_CURTAIN_AIRBAG',
      },
      { key: 'alarm', label: 'Alarme', mlId: 'HAS_ALARM' },
      { key: 'armored', label: 'Blindado', mlId: 'ARMORED' },
    ],
  },
  {
    label: 'Conforto',
    features: [
      {
        key: 'airConditioning',
        label: 'Ar-condicionado',
        mlId: 'HAS_AIR_CONDITIONING',
      },
      {
        key: 'powerWindows',
        label: 'Vidros elétricos',
        mlId: 'HAS_POWER_WINDOWS',
      },
      {
        key: 'powerDoorLocks',
        label: 'Travas elétricas',
        mlId: 'HAS_POWER_DOOR_LOCKS',
      },
      {
        key: 'electricMirrors',
        label: 'Retrovisores elétricos',
        mlId: 'HAS_ELECTRIC_MIRRORS',
      },
      {
        key: 'leatherUpholstery',
        label: 'Bancos em couro',
        mlId: 'HAS_LEATHER_UPHOLSTERY',
      },
      {
        key: 'heightAdjustableDriverSeat',
        label: 'Banco do motorista com ajuste de altura',
        mlId: 'HAS_HEIGHT_ADJUSTABLE_DRIVER_SEAT',
      },
      {
        key: 'rearFoldingSeat',
        label: 'Banco traseiro rebatível',
        mlId: 'HAS_REAR_FOLDING_SEAT',
      },
      { key: 'slidingRoof', label: 'Teto solar', mlId: 'HAS_SLIDING_ROOF' },
    ],
  },
  {
    label: 'Direção e assistência',
    features: [
      { key: 'autopilot', label: 'Piloto automático', mlId: 'HAS_AUTOPILOT' },
      {
        key: 'parkingSensor',
        label: 'Sensor de estacionamento',
        mlId: 'HAS_PARKING_SENSOR',
      },
      { key: 'rainSensor', label: 'Sensor de chuva', mlId: 'HAS_RAIN_SENSOR' },
      {
        key: 'lightOnReminder',
        label: 'Aviso de farol ligado',
        mlId: 'HAS_LIGHT_ON_REMINDER',
      },
      {
        key: 'onboardComputer',
        label: 'Computador de bordo',
        mlId: 'HAS_ONBOARD_COMPUTER',
      },
      {
        key: 'steeringWheelControl',
        label: 'Comandos no volante',
        mlId: 'HAS_STEERING_WHEEL_CONTROL',
      },
    ],
  },
  {
    label: 'Som e conexão',
    features: [
      { key: 'usb', label: 'Entrada USB', mlId: 'HAS_USB' },
      {
        key: 'auxiliaryPort',
        label: 'Entrada auxiliar',
        mlId: 'HAS_AUXILIARY_PORT',
      },
      { key: 'amfmRadio', label: 'Rádio AM/FM', mlId: 'HAS_AMFM_RADIO' },
      { key: 'mp3Player', label: 'MP3', mlId: 'HAS_MP3_PLAYER' },
    ],
  },
  {
    label: 'Exterior',
    features: [
      {
        key: 'alloyWheels',
        label: 'Rodas de liga leve',
        mlId: 'HAS_ALLOY_WHEELS',
      },
      { key: 'fogLight', label: 'Farol de neblina', mlId: 'HAS_FOG_LIGHT' },
      {
        key: 'rearFoglights',
        label: 'Luz de neblina traseira',
        mlId: 'HAS_REAR_FOGLIGHTS',
      },
      {
        key: 'windscreenWiper',
        label: 'Limpador de para-brisa',
        mlId: 'HAS_WINDSCREEN_WIPER',
      },
    ],
  },
] as const;

export const FEATURES = FEATURE_GROUPS.flatMap((group) => [...group.features]);
export const FEATURE_KEYS: string[] = FEATURES.map((feature) => feature.key);

export const OPTIONS = {
  bodyType: [
    'Hatch',
    'Sedã',
    'Perua',
    'Coupé',
    'Conversível',
    'Minivan',
    'Monovolume',
    'Off-Road',
    'Van',
    'Furgão',
  ],
  condition: ['Usado', 'Novo'],
  fuelType: [
    'Gasolina e álcool',
    'Gasolina',
    'Álcool',
    'Etanol',
    'Diesel',
    'Elétrico',
    'Gasolina e elétrico',
    'Híbrido/Gasolina',
    'Álcool e gás natural',
    'Tetra-combustible',
  ],
  steering: ['Elétrica', 'Hidráulica', 'Mecânica', 'Assistida'],
  transmission: [
    'Manual',
    'Automática',
    'Automática sequencial',
    'Semiautomática',
  ],
  traction: [
    'Dianteira',
    'Traseira',
    'Integral',
    '4x2',
    '4x4',
    '6x2',
    '6x4',
    '6x6',
  ],
};

export const catalog = { options: OPTIONS, featureGroups: FEATURE_GROUPS };
