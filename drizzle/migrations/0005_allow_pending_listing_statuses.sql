ALTER TABLE public.property_listings DROP CONSTRAINT property_listings_status_check;
ALTER TABLE public.property_listings ADD CONSTRAINT property_listings_status_check CHECK (status IN ('draft','pending','published','rejected'));
ALTER TABLE public.property_listings ADD COLUMN requires_review boolean NOT NULL DEFAULT false;
CREATE OR REPLACE FUNCTION public.enforce_listing_review() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 IF NEW.status NOT IN ('draft','pending','published','rejected') THEN RAISE EXCEPTION 'Invalid listing status'; END IF;
 IF public.has_role(auth.uid(),'admin') OR auth.role()='service_role' THEN
 IF NEW.status='rejected' THEN NEW.requires_review=true; ELSIF NEW.status='published' THEN NEW.requires_review=false; END IF;
 ELSE
 IF TG_OP='INSERT' THEN NEW.requires_review=false;
 ELSE IF NEW.owner_id<>OLD.owner_id OR NEW.review_note<>OLD.review_note OR NEW.requires_review<>OLD.requires_review THEN RAISE EXCEPTION 'Reviewer-only fields'; END IF; END IF;
 IF NEW.status='rejected' THEN RAISE EXCEPTION 'Only reviewers may reject listings'; END IF;
 IF NEW.status='published' AND (NEW.requires_review OR NOT EXISTS(SELECT 1 FROM public.advertiser_checks WHERE user_id=NEW.owner_id AND trusted)) THEN NEW.status='pending'; END IF;
 END IF; RETURN NEW; END $$;