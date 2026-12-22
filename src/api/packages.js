import { programs } from '../content/programs.js';
import { supabase } from '../lib/supabase.js';
import { ApiError } from './client.js';

const COLUMNS = 'id, program, counseller_id, session_amount, package_name, description, child_sessions, parent_sessions, discount_percentage, is_recommended, display_order';

// The "program" column may hold a program's name or its id. Capitals, punctuation and "&" or "and" don't matter.
const simplify = (text) => (text ?? '').toLowerCase().replace(/\band\b|[^a-z0-9]/g, '');
export const programIdOf = (value) => programs.find((p) => [p.id, p.name].map(simplify).includes(simplify(value)))?.id;

/** Every active package, read straight from the Supabase "packages" table. One row is one counsellor's package for one program. */
export async function loadPackages() {
  const { data, error } = supabase
    ? await supabase.from('packages').select(COLUMNS).eq('is_active', true).order('display_order')
    : { error: 'Supabase isn’t connected' };
  if (error) {
    console.error('Could not read packages:', error);
    throw new ApiError(0, 'PACKAGES', 'We couldn’t load the packages. Please try again in a moment.');
  }
  // Supabase answers [] both when there are no active packages and when its row-level security hides them.
  if (!data.length) console.warn('No packages could be read. If the table has active rows, visitors aren’t allowed to read them: run supabase/migrations/20261221000001_packages_public_read.sql in the Supabase SQL Editor.');
  const unknown = [...new Set(data.map((row) => row.program))].filter((value) => !programIdOf(value));
  if (unknown.length) console.warn('These programs in the packages table aren’t on the website, so their packages are hidden:', unknown);
  return data.map((row) => ({
    id: row.id,
    programId: programIdOf(row.program),
    counsellorId: row.counseller_id, // counseller_profiles.user_id
    fee: Number(row.session_amount), // per session
    name: row.package_name,
    description: row.description,
    childSessions: row.child_sessions ?? 0,
    parentSessions: row.parent_sessions ?? 0,
    discountPct: Number(row.discount_percentage ?? 0),
    recommended: Boolean(row.is_recommended),
  }));
}
