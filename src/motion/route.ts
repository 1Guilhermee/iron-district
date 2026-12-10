/** Floor plan in tour order (content.facilities.areas): [x, y, width, height] per zone. */
export const zones = [[4,156,92,120],[96,156,74,120],[4,4,166,120],[170,4,130,120],[300,4,116,120],[300,156,116,120],[236,156,64,120],[170,156,66,120]];
export const route = [[50,276],[50,216],[133,216],[133,140],[87,140],[87,64],[235,64],[358,64],[358,216],[268,216],[203,216]];
/** Index in `route` where each zone's stop sits. */
export const stops = [1,2,5,6,7,8,9,10];
const lengths = route.map((_, i) => i === 0 ? 0 : Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]));
const total = lengths.reduce((sum, n) => sum + n, 0);
/** Share of the route length covered when the line reaches each point. */
export const along = lengths.map((_, i) => lengths.slice(0, i + 1).reduce((sum, n) => sum + n, 0) / total);
export const routePath = 'M ' + route.map(point => point.join(' ')).join(' L ');
