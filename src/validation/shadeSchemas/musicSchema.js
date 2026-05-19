import * as yup from 'yup';

export const musicSchema = yup.object().shape({
  artists: yup
    .array()
    .of(yup.string().max(100))
    .min(1, 'Add at least one artist')
    .required(),
  songs: yup.array().of(yup.string().max(150)).max(20).optional(),
  genres: yup
    .array()
    .of(yup.string().max(50))
    .min(1, 'Pick at least one genre')
    .required(),
  moodDescription: yup.string().max(200).optional(),
});
