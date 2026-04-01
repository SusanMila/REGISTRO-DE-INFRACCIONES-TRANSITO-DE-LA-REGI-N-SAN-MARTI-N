export interface TrafficViolation {
  ID_REGISTRO: string;
  ACTA: string;
  FECHA: string;
  HORA_INFRACCION: string;
  ID_PERSONA_DNI: string;
  D_INFRACCION: string;
  UBIGEO: string;
  DEPARTAMENTO: string;
  COD_PROVINCIA: string;
  PROVINCIA: string;
  COD_DISTRITO: string;
  DISTRITO: string;
  ALTITUD: string;
  LATITUD: number;
  LONGITUD: number;
  FECHA_CORTE: string;
  // Derived fields
  parsedDate?: Date;
  hour?: number;
}

export interface DashboardStats {
  totalViolations: number;
  provincesCount: number;
  districtsCount: number;
  topViolationType: string;
}
