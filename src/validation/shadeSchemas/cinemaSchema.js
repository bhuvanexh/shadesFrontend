import * as yup from 'yup';

export const cinemaSchema = yup.object().shape({
  films: yup
    .array()
    .of(yup.string().max(200))
    .min(1, 'Add at least one film')
    .required(),
  directors: yup.array().of(yup.string().max(150)).max(20).optional(),
  genres: yup
    .array()
    .of(yup.string().max(50))
    .min(1, 'Pick at least one genre')
    .required(),
  line: yup.string().max(200).optional(),
});
