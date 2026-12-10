/** Small state shared between the scroll drivers and the buttons that steer them (never React state). */
export const facilityState = {current: 0, target: null as number | null};
export const classState = {index: 0, target: null as number | null};
export const heroState: {object?: {update(progress: number): void}; progress: number; drawn: boolean} = {progress: 0, drawn: false};
