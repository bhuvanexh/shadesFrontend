import * as yup from 'yup';

export const hobbiesSchema = yup.object().shape({
  hobbies: yup
    .array()
    .of(yup.string().max(80))
    .min(1, 'Add at least one hobby')
    .required(),
  placesVisited: yup.array().of(yup.string().max(120)).max(100).optional(),
  bucketList: yup.array().of(yup.string().max(120)).max(100).optional(),
  oneLiner: yup.string().max(200).optional(),
});
