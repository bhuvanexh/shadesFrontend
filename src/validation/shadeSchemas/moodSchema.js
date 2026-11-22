import * as yup from 'yup';

export const moodSchema = yup.object().shape({
  mood: yup
    .string()
    .trim()
    .min(1, 'A word or short phrase')
    .max(50, 'Keep it short')
    .required('Mood is required'),
  description: yup.string().max(200).optional(),
});
