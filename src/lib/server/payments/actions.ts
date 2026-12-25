import {dev} from '$app/environment';
import {error,fail,type Action} from '@sveltejs/kit';
import {requireAdmin} from '../admin/auth';
import {approvalInput,approvePaymentMatches,PaymentError,manualReviewInput,reviewPaymentException,undoReviewInput,undoPaymentReview} from './ledger';
export const paymentApprovalAction:Action=async event=>{
  if(!dev)error(404,'Not found');
  const {db,admin}=requireAdmin(event);
  const fields=await event.request.formData();
  const eventId=String(fields.get('eventId')??'').slice(0,100);
  const invalid=()=>fail(400,{paymentError:'invalid',paymentEventId:eventId});
  if([...fields.keys()].some(key=>!['matches','eventId','bankChecked'].includes(key)))return invalid();
  let matches:unknown;
  try {const value=String(fields.get('matches')??'');if(value.length>30000)throw Error();matches=JSON.parse(value);}catch{return invalid();}
  const parsed=approvalInput.safeParse({matches,eventId,bankChecked:fields.get('bankChecked')==='on'});
  if(!parsed.success || event.url.searchParams.get('event')!==parsed.data.eventId)return invalid();
  try {const result=await approvePaymentMatches(db,admin.id,parsed.data);return {paymentApproved:result.approved,paymentEventId:parsed.data.eventId};}
  catch(e){return fail(409,{paymentError:e instanceof PaymentError?e.code:'conflict',paymentEventId:parsed.data.eventId});}
};

export const paymentExceptionAction:Action=async event=>{
  if(!dev)error(404);
  const {db,admin}=requireAdmin(event),fields=await event.request.formData();
  const eventId=String(fields.get('eventId')??'');
  if([...fields.keys()].some(key=>!['eventId','reference','bankReference','receivedCents','expectedCents','version','bankChecked'].includes(key)))return fail(400,{paymentError:'invalid',paymentEventId:eventId});
  const parsed=manualReviewInput.safeParse({eventId,reference:fields.get('reference'),bankReference:fields.get('bankReference'),receivedCents:Number(fields.get('receivedCents')),
    expectedCents:Number(fields.get('expectedCents')),version:Number(fields.get('version')),bankChecked:fields.get('bankChecked')==='on'});
  if(!parsed.success || event.url.searchParams.get('event')!==eventId)return fail(400,{paymentError:'invalid',paymentEventId:eventId});
  try{const result=await reviewPaymentException(db,admin.id,parsed.data);return {paymentReviewed:result.reviewed,paymentEventId:eventId};}
  catch(e){return fail(409,{paymentError:e instanceof PaymentError?e.code:'conflict',paymentEventId:eventId});}
};
export const paymentUndoAction:Action=async event=>{
  if(!dev)error(404);
  const {db,admin}=requireAdmin(event),fields=await event.request.formData(),eventId=String(fields.get('eventId')??'');
  if([...fields.keys()].some(key=>!['eventId','reviewId','version'].includes(key)))return fail(400,{paymentError:'invalid',paymentEventId:eventId});
  const parsed=undoReviewInput.safeParse({eventId,reviewId:fields.get('reviewId'),version:Number(fields.get('version'))});
  if(!parsed.success || event.url.searchParams.get('event')!==eventId)return fail(400,{paymentError:'invalid',paymentEventId:eventId});
  try{const result=await undoPaymentReview(db,admin.id,parsed.data);return {paymentUndone:result.undone,paymentEventId:eventId};}
  catch(e){return fail(409,{paymentError:e instanceof PaymentError?e.code:'conflict',paymentEventId:eventId});}
};
