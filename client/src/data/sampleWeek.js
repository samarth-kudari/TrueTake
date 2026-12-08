/**
 * Clearly labeled SAMPLE WEEK illustrative gig dataset.
 * Includes profitable peak trips alongside realistic long-distance low-pay trips
 * that lose money once petrol, wear, and deductions are counted.
 */
export const SAMPLE_WEEK = {
  label: 'Sample week, not real platform data',
  hoursLoggedIn: 48,
  trips: [
    { id: 't1', day: 'Mon', timeLabel: '8:30 am', timeBlock: 'Morning (8–12)', platform: 'Food Delivery', grossPay: 95, distanceKm: 4.0, activeMins: 22, deduction: 8 },
    { id: 't2', day: 'Mon', timeLabel: '1:15 pm', timeBlock: 'Lunch (12–4)', platform: 'Food Delivery', grossPay: 155, distanceKm: 5.2, activeMins: 27, deduction: 12 },
    { id: 't3', day: 'Mon', timeLabel: '4:40 pm', timeBlock: 'Afternoon (4–7)', platform: 'Quick Commerce', grossPay: 40, distanceKm: 11.2, activeMins: 36, deduction: 4 },
    { id: 't4', day: 'Mon', timeLabel: '8:20 pm', timeBlock: 'Dinner (7–11)', platform: 'Food Delivery', grossPay: 220, distanceKm: 4.8, activeMins: 25, deduction: 18 },
    { id: 't5', day: 'Tue', timeLabel: '9:10 am', timeBlock: 'Morning (8–12)', platform: 'Parcel', grossPay: 75, distanceKm: 7.5, activeMins: 32, deduction: 6 },
    { id: 't6', day: 'Tue', timeLabel: '12:50 pm', timeBlock: 'Lunch (12–4)', platform: 'Food Delivery', grossPay: 170, distanceKm: 4.9, activeMins: 24, deduction: 14 },
    { id: 't7', day: 'Tue', timeLabel: '5:10 pm', timeBlock: 'Afternoon (4–7)', platform: 'Food Delivery', grossPay: 46, distanceKm: 14.0, activeMins: 42, deduction: 6 },
    { id: 't8', day: 'Tue', timeLabel: '8:45 pm', timeBlock: 'Dinner (7–11)', platform: 'Food Delivery', grossPay: 240, distanceKm: 5.1, activeMins: 26, deduction: 19 },
    { id: 't9', day: 'Wed', timeLabel: '1:30 pm', timeBlock: 'Lunch (12–4)', platform: 'Quick Commerce', grossPay: 135, distanceKm: 3.4, activeMins: 19, deduction: 11 },
    { id: 't10', day: 'Wed', timeLabel: '4:15 pm', timeBlock: 'Afternoon (4–7)', platform: 'Parcel', grossPay: 42, distanceKm: 12.5, activeMins: 40, deduction: 5 },
    { id: 't11', day: 'Wed', timeLabel: '9:05 pm', timeBlock: 'Dinner (7–11)', platform: 'Food Delivery', grossPay: 230, distanceKm: 5.0, activeMins: 25, deduction: 18 },
    { id: 't12', day: 'Thu', timeLabel: '10:05 am', timeBlock: 'Morning (8–12)', platform: 'Quick Commerce', grossPay: 105, distanceKm: 3.8, activeMins: 20, deduction: 8 },
    { id: 't13', day: 'Thu', timeLabel: '3:50 pm', timeBlock: 'Afternoon (4–7)', platform: 'Food Delivery', grossPay: 44, distanceKm: 13.5, activeMins: 41, deduction: 6 },
    { id: 't14', day: 'Thu', timeLabel: '8:35 pm', timeBlock: 'Dinner (7–11)', platform: 'Food Delivery', grossPay: 260, distanceKm: 5.4, activeMins: 27, deduction: 21 },
    { id: 't15', day: 'Fri', timeLabel: '1:05 pm', timeBlock: 'Lunch (12–4)', platform: 'Food Delivery', grossPay: 185, distanceKm: 4.6, activeMins: 23, deduction: 15 },
    { id: 't16', day: 'Fri', timeLabel: '9:15 pm', timeBlock: 'Dinner (7–11)', platform: 'Food Delivery', grossPay: 285, distanceKm: 5.2, activeMins: 26, deduction: 23 },
    { id: 't17', day: 'Sat', timeLabel: '1:10 pm', timeBlock: 'Lunch (12–4)', platform: 'Food Delivery', grossPay: 195, distanceKm: 4.4, activeMins: 22, deduction: 16 },
    { id: 't18', day: 'Sat', timeLabel: '4:55 pm', timeBlock: 'Afternoon (4–7)', platform: 'Parcel', grossPay: 52, distanceKm: 15.0, activeMins: 45, deduction: 7 },
    { id: 't19', day: 'Sat', timeLabel: '8:50 pm', timeBlock: 'Dinner (7–11)', platform: 'Food Delivery', grossPay: 310, distanceKm: 5.6, activeMins: 28, deduction: 25 },
    { id: 't20', day: 'Sun', timeLabel: '1:25 pm', timeBlock: 'Lunch (12–4)', platform: 'Food Delivery', grossPay: 225, distanceKm: 4.7, activeMins: 24, deduction: 18 },
    { id: 't21', day: 'Sun', timeLabel: '8:40 pm', timeBlock: 'Dinner (7–11)', platform: 'Food Delivery', grossPay: 325, distanceKm: 5.8, activeMins: 29, deduction: 26 },
  ],
};
