import {it,expect} from 'vitest';
import {parseBankCsv} from '../src/lib/payment-csv';
import {parseStatementDate,statementFilenameRange,checkStatementPeriod,type StatementDates} from '../src/lib/payment-statement-period';

const opening=Date.parse('2026-12-08T00:00:00+01:00'),cutoff=Date.parse('2027-01-02T16:00:00+01:00');
const dates=(...values:string[]):StatementDates=>({values:values.map((date,i)=>({row:i+2,date})),unreadableRows:[]});
const check=(filename:string,evidence=dates('2026-12-24'),today='2026-12-24')=>checkStatementPeriod(filename,evidence,opening,cutoff,today);

it('reads the two leading filename dates without retaining account details or needing an extension',()=>{
  const filename='2026-12-24_2026-12-24_PRIVATE_ACCOUNT_export';
  expect(statementFilenameRange(filename)).toEqual({range:{from:'2026-12-24',to:'2026-12-24'},invalid:false});
  expect(JSON.stringify(check(filename))).not.toContain('PRIVATE_ACCOUNT');
});
it('flags a one-day export that misses earlier registration days',()=>{
  const result=check('2026-12-24_2026-12-24_TEST_export.csv');
  expect(result.required).toEqual({from:'2026-12-08',to:'2027-01-02'});
  expect(result.issues).toEqual(['incomplete']);
});
it('requires the full closing-deadline period even for an early review',()=>{
  const filename='2026-12-08_2026-12-24_TEST_export.csv';
  expect(check(filename).issues).toEqual(['incomplete']);expect(check(filename).blocking).toBe(true);
  const final=check(filename,dates('2026-12-24'),'2027-01-02');
  expect(final.required.to).toBe('2027-01-02');expect(final.issues).toContain('incomplete');
  expect(check('2026-12-08_2027-01-02_TEST_export.csv',dates('2027-01-02'),'2027-01-03').issues).toEqual([]);
});
it('does not mistake quiet days with no transactions for missing export coverage',()=>{
  expect(check('2026-12-08_2027-01-02_TEST_export.csv',dates('2026-12-20','2026-12-24')).issues).toEqual([]);
});
it('allows a provider filename change only when readable CSV dates look consistent',()=>{
  expect(check('renamed.csv',dates('2026-12-08','2026-12-24'))).toMatchObject({issues:['filename_missing'],fallback:true,blocking:false});
  expect(check('2026-02-30_2027-01-02_TEST_export.csv').issues).toContain('filename_invalid');
  expect(check('2027-01-02_2026-12-08_TEST_export.csv').issues).toContain('filename_invalid');
});
it('warns about a wider export, dates outside filename/event and future transactions',()=>{
  const result=check('2026-12-01_2027-01-03_TEST_export.csv',dates('2026-11-30','2026-12-25'));
  expect(result.issues).toEqual(['broader','outside_filename','outside_dinner','future_dates']);
  expect(result.outsideFilename).toEqual([2]);expect(result.outsideDinner).toEqual([2]);expect(result.futureRows).toEqual([3]);
});
it('validates actual calendar dates and converts explicitly zoned timestamps to Amsterdam',()=>{
  expect(parseStatementDate('2026-02-29')).toBeNull();expect(parseStatementDate('2024-02-29')).toBe('2024-02-29');
  expect(parseStatementDate('2026-12-24 25:00:00')).toBeNull();
  expect(parseStatementDate('2026-12-24T23:30:00Z')).toBe('2026-12-25');
  expect(parseStatementDate('2026-07-01T22:30:00Z')).toBe('2026-07-02');
  expect(parseStatementDate('2026-12-24 23:30:00')).toBe('2026-12-24');
});
it('extracts Date-column evidence while discarding unreadable cells and bank identities',()=>{
  const parsed=parseBankCsv('Date,Amount,Description,Account,Name\n2026-12-24,7.00,TGV-7K4M-AB,PRIVATE_IBAN,PRIVATE_PAYER\nPRIVATE_DATE_CELL,7.00,TGV-7K4M-AC,PRIVATE_IBAN,PRIVATE_PAYER');
  expect(parsed.dates).toEqual({values:[{row:2,date:'2026-12-24'}],unreadableRows:[3]});
  expect(JSON.stringify(parsed)).not.toContain('PRIVATE');
  expect(check('2026-12-08_2027-01-02_TEST_export.csv',parsed.dates).issues).toEqual(['unreadable_dates']);
});
it('handles unknown opening dates and future unopened events without reversed required ranges',()=>{
  expect(checkStatementPeriod('2026-12-08_2026-12-24_TEST_export.csv',dates('2026-12-24'),0,cutoff,'2026-12-24').issues).toContain('unknown_opening');
  const result=check('2026-12-08_2027-01-02_TEST_export.csv',dates(),'2026-12-01');
  expect(result.issues).toContain('not_open_yet');expect(result.required).toEqual({from:'2026-12-08',to:'2027-01-02'});
});
it('blocks known wrong periods and unreadable content without an override path',()=>{
  expect(check('2026-12-24_2026-12-24_TEST_export.csv').blocking).toBe(true);
  expect(check('2026-12-01_2027-01-03_TEST_export.csv').blocking).toBe(true);
  expect(check('2026-12-08_2027-01-02_TEST_export.csv')).toMatchObject({blocking:false,fallback:false});
  expect(check('renamed.csv',{values:[],unreadableRows:[2]}).blocking).toBe(true);
});
