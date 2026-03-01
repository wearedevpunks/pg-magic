export type Developer = {
  id: string;
  name: string;
  email: string;
  homeCity: string;
};

export type Stack = {
  id: number;
  name: string;
};

export type Project = {
  id: string;
  name: string;
  summary: string;
  status: string;
};

export type Hackathon = {
  id: string;
  name: string;
  city: string;
  startsAt: string;
  requiredStackId: number | null;
};

export type GeoPoint = {
  lon: number;
  lat: number;
};
