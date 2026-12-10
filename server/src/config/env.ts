import 'dotenv/config';

// Week maths depends on the process timezone, so set it before any dates are created.
process.env.TZ = process.env.TZ || 'Asia/Kolkata';
