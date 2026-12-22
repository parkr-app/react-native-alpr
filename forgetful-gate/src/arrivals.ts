export const ARRIVALS = {
  Resident: require('../assets/arrivals/resident.jpg') as number,
  Stranger: require('../assets/arrivals/stranger.jpg') as number,
};

export type Arrival = keyof typeof ARRIVALS;
