import * as yup from 'yup';

export const booksSchema = yup.object().shape({
  books: yup
    .array()
    .of(yup.string().max(200))
    .min(1, 'Add at least one book')
    .required(),
  authors: yup.array().of(yup.string().max(150)).max(20).optional(),
  genres: yup
    .array()
    .of(yup.string().max(50))
    .min(1, 'Pick at least one genre')
    .required(),
  currentlyReading: yup.string().max(200).optional(),
});
