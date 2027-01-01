-- Run with psql -v ON_ERROR_STOP=1 -f src/test/selected-record-security.sql
-- against a fresh isolated PostgreSQL database. Never use the live connection.
\set ON_ERROR_STOP on
\ir selected-record-security-fixture.sql
\ir ../../drizzle/migrations/0006_protect_selected_customer_records.sql
BEGIN;
INSERT INTO public.client_support_tickets (id,user_id,client_email,subject,category,reference,message,created_at,status)
VALUES ('11111111-1111-4111-8111-111111111111','11111111-1111-4111-8111-111111111111','client@example.com','Original subject','support','REF','Original complaint',now(),'open');
INSERT INTO public.privacy_data_requests (id,request_type,requester_name,requester_email,request_details,created_at,status)
VALUES ('11111111-1111-4111-8111-111111111111','access','Original client','client@example.com','Original request','2000-01-01','received');
INSERT INTO public.project_artwork_reviews (id,project_id,file_path,file_name,version,created_by,created_at,status)
VALUES ('11111111-1111-4111-8111-111111111111','11111111-1111-4111-8111-111111111111','11111111-1111-4111-8111-111111111111/22222222-2222-4222-8222-222222222222.pdf','proof.pdf',1,'11111111-1111-4111-8111-111111111111',now(),'pending');
DO $$
DECLARE statement text; rejected boolean;
BEGIN
  FOREACH statement IN ARRAY ARRAY[
    $q$UPDATE public.client_support_tickets SET user_id='22222222-2222-4222-8222-222222222222'$q$,
    $q$UPDATE public.client_support_tickets SET message='Rewritten complaint'$q$,
    $q$UPDATE public.client_support_tickets SET client_email='other@example.com'$q$,
    $q$UPDATE public.client_support_tickets SET created_at='2000-01-01'$q$
  ] LOOP
    rejected := false;
    BEGIN EXECUTE statement; EXCEPTION WHEN raise_exception THEN rejected := SQLERRM='Original support request fields cannot be changed'; END;
    IF NOT rejected THEN RAISE EXCEPTION 'Support integrity test failed: %',statement; END IF;
  END LOOP;
END $$;
UPDATE public.client_support_tickets SET admin_reply='A legitimate reply',status='resolved';
DO $$
DECLARE statement text; rejected boolean;
BEGIN
  FOREACH statement IN ARRAY ARRAY[
    $q$UPDATE public.privacy_data_requests SET created_at='2000-01-01'$q$,
    $q$UPDATE public.privacy_data_requests SET requester_email='other@example.com'$q$,
    $q$UPDATE public.privacy_data_requests SET request_details='Rewritten request'$q$
  ] LOOP
    rejected := false;
    BEGIN EXECUTE statement; EXCEPTION WHEN raise_exception THEN rejected := SQLERRM='Original privacy request fields cannot be changed'; END;
    IF NOT rejected THEN RAISE EXCEPTION 'Privacy integrity test failed: %',statement; END IF;
  END LOOP;
  IF EXISTS(SELECT 1 FROM public.privacy_data_requests WHERE created_at='2000-01-01') THEN RAISE EXCEPTION 'Privacy insert trusted caller date'; END IF;
END $$;
UPDATE public.privacy_data_requests SET status='completed',completed_at='2000-01-01',identity_status='verified';
UPDATE public.privacy_data_requests SET completed_at='2000-01-01',decision_notes='Legitimate notes';
DO $$ BEGIN
  IF EXISTS(SELECT 1 FROM public.privacy_data_requests WHERE completed_at='2000-01-01' OR completed_at IS NULL) THEN RAISE EXCEPTION 'Privacy completion date was falsified'; END IF;
END $$;
DO $$
DECLARE statement text; rejected boolean;
BEGIN
  FOREACH statement IN ARRAY ARRAY[
    $q$UPDATE public.project_artwork_reviews SET project_id='22222222-2222-4222-8222-222222222222'$q$,
    $q$UPDATE public.project_artwork_reviews SET file_path='22222222-2222-4222-8222-222222222222/proof.pdf'$q$,
    $q$UPDATE public.project_artwork_reviews SET created_by='22222222-2222-4222-8222-222222222222'$q$
  ] LOOP
    rejected := false;
    BEGIN EXECUTE statement; EXCEPTION WHEN raise_exception THEN rejected := SQLERRM='Artwork proof ownership and original file cannot be changed'; END;
    IF NOT rejected THEN RAISE EXCEPTION 'Artwork integrity test failed: %',statement; END IF;
  END LOOP;
  rejected := false;
  BEGIN
    INSERT INTO public.project_artwork_reviews(project_id,file_path) VALUES('11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222222/proof.pdf');
  EXCEPTION WHEN raise_exception THEN rejected := SQLERRM='Artwork file must belong to this project'; END;
  IF NOT rejected THEN RAISE EXCEPTION 'Cross-project artwork insert was accepted'; END IF;
END $$;
UPDATE public.project_artwork_reviews SET status='approved',client_comment='Approved by client',reviewed_at=now();
ROLLBACK;