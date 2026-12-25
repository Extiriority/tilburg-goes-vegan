import { z } from 'zod';
import { readDietaryForm } from '$lib/dietary';

const optionalText = (max: number) => z.string().trim().max(max).transform(value => value || null);
export const registrationInput = z.object({
  eventId: z.string().min(1).max(100),
  fullName: z.string().trim().max(160).default(''),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  extraGuests: z.coerce.number().int().min(0).max(99).default(0),
  role: z.enum(['guest', 'helper_chef', 'chef']),
  language: z.enum(['en', 'nl']),
  undecided: z.boolean(),
  dietaryNotes: optionalText(2000),
  dietaryConsent: z.boolean(),
  comments: optionalText(2000),
  submissionToken: z.string().min(50).max(150)
}).refine(value => value.role !== 'helper_chef' || !!value.fullName, {path:['fullName'],message:'helper_name_required'})
  .refine(value => value.role !== 'helper_chef' || value.extraGuests===0, {path:['extraGuests'],message:'helper_individual_signup'})
  .refine(value => value.role !== 'chef', { path: ['role'], message: 'chef_by_organizer_only' }).refine(value => !value.dietaryNotes || value.dietaryConsent, { path: ['dietaryConsent'], message: 'dietary_consent' });

export const detailsInput = z.object({
  version: z.coerce.number().int().nonnegative(),
  dietaryNotes: optionalText(2000),
  dietaryConsent: z.boolean(),
  comments: optionalText(2000)
}).refine(value => !value.dietaryNotes || value.dietaryConsent, { path: ['dietaryConsent'], message: 'dietary_consent' });

export type RegistrationInput = Omit<z.infer<typeof registrationInput>, 'extraGuests'> & { extraGuests?: number };
export type DetailsInput = z.infer<typeof detailsInput>;

export function readRegistrationForm(form: FormData) {
  return registrationInput.safeParse({
    eventId: form.get('eventId'), fullName: form.get('fullName') ?? '', email: form.get('email'), role: form.get('role'), language: form.get('language'),
    extraGuests: form.get('extraGuests') ?? 0, undecided: form.get('undecided') === 'on', dietaryNotes: readDietaryForm(form), dietaryConsent: form.get('dietaryConsent') === 'on',
    comments: form.get('comments') ?? '', submissionToken: form.get('submissionToken')
  });
}
