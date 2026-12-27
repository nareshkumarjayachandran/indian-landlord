CREATE OR REPLACE FUNCTION public.enforce_listing_review() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 IF NEW.status NOT IN ('draft','pending','published','rejected') THEN RAISE EXCEPTION 'Invalid listing status'; END IF;
 IF NOT public.has_role(auth.uid(),'admin') AND auth.role()<>'service_role' THEN
 IF TG_OP='UPDATE' AND (NEW.owner_id<>OLD.owner_id OR NEW.review_note<>OLD.review_note) THEN RAISE EXCEPTION 'Reviewer-only fields'; END IF;
 IF NEW.status='rejected' THEN RAISE EXCEPTION 'Only reviewers may reject listings'; END IF;
 IF NEW.status='published' THEN
 IF NOT EXISTS(SELECT 1 FROM public.advertiser_checks WHERE user_id=NEW.owner_id AND trusted) THEN NEW.status='pending';
 ELSIF TG_OP='UPDATE' THEN IF OLD.status='rejected' THEN NEW.status='pending'; END IF; END IF;
 END IF; END IF; RETURN NEW; END $$;
DROP POLICY "Read published property photos" ON storage.objects;
CREATE POLICY "Visitors read published property photos" ON storage.objects FOR SELECT TO anon USING(bucket_id='property-photos' AND EXISTS(SELECT 1 FROM public.property_listings p WHERE p.id::text=(storage.foldername(storage.objects.name))[2] AND storage.objects.name=ANY(p.photo_paths) AND p.status='published'));
CREATE POLICY "Members read published own or review photos" ON storage.objects FOR SELECT TO authenticated USING(bucket_id='property-photos' AND EXISTS(SELECT 1 FROM public.property_listings p WHERE p.id::text=(storage.foldername(storage.objects.name))[2] AND storage.objects.name=ANY(p.photo_paths) AND (p.status='published' OR p.owner_id=(select auth.uid()) OR (select public.has_role((select auth.uid()),'admin')))));
CREATE FUNCTION public.validate_profile_phone() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN IF length(NEW.phone)>30 OR (NEW.phone<>'' AND NEW.phone !~ '^\+?[0-9 ()-]{7,30}$') OR (NEW.phone_reveal_enabled AND length(NEW.phone)<7) THEN RAISE EXCEPTION 'Add a valid phone number before enabling phone reveal'; END IF; RETURN NEW; END $$;
CREATE TRIGGER validate_profile_phone BEFORE INSERT OR UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.validate_profile_phone();
REVOKE ALL ON FUNCTION public.validate_profile_phone() FROM PUBLIC,anon,authenticated;