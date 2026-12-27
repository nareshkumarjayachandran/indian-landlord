CREATE TYPE public.app_role AS ENUM ('admin');
CREATE TABLE public.user_roles (user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL, role public.app_role NOT NULL, PRIMARY KEY(user_id,role));
GRANT SELECT ON public.user_roles TO authenticated; GRANT ALL ON public.user_roles TO service_role; ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own roles" ON public.user_roles FOR SELECT TO authenticated USING(user_id=(select auth.uid()));
CREATE FUNCTION public.has_role(_user_id uuid,_role public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role=_role) $$;
REVOKE ALL ON FUNCTION public.has_role(uuid,public.app_role) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.has_role(uuid,public.app_role) TO authenticated,service_role;
ALTER TABLE public.profiles ADD COLUMN phone text NOT NULL DEFAULT '', ADD COLUMN phone_reveal_enabled boolean NOT NULL DEFAULT false;
CREATE TABLE public.advertiser_checks (user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE, trusted boolean NOT NULL DEFAULT false, rera_number text NOT NULL DEFAULT '', rera_status text NOT NULL DEFAULT 'none', review_note text NOT NULL DEFAULT '');
GRANT SELECT ON public.advertiser_checks TO authenticated; GRANT ALL ON public.advertiser_checks TO service_role; ALTER TABLE public.advertiser_checks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own or reviewed checks" ON public.advertiser_checks FOR SELECT TO authenticated USING(user_id=(select auth.uid()) OR (select public.has_role((select auth.uid()),'admin')));
ALTER TABLE public.property_listings ADD COLUMN review_note text NOT NULL DEFAULT '';
CREATE FUNCTION public.enforce_listing_review() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 IF NEW.status NOT IN ('draft','pending','published','rejected') THEN RAISE EXCEPTION 'Invalid listing status'; END IF;
 IF NOT public.has_role(auth.uid(),'admin') AND auth.role()<>'service_role' THEN
 IF TG_OP='UPDATE' AND (NEW.owner_id<>OLD.owner_id OR NEW.review_note<>OLD.review_note) THEN RAISE EXCEPTION 'Reviewer-only fields'; END IF;
 IF NEW.status='rejected' THEN RAISE EXCEPTION 'Only reviewers may reject listings'; END IF;
 IF NEW.status='published' AND NOT EXISTS(SELECT 1 FROM public.advertiser_checks WHERE user_id=NEW.owner_id AND trusted) THEN NEW.status='pending'; END IF;
 END IF; RETURN NEW; END $$;
CREATE TRIGGER enforce_listing_review BEFORE INSERT OR UPDATE ON public.property_listings FOR EACH ROW EXECUTE FUNCTION public.enforce_listing_review();
DROP POLICY "Members read public or own listings" ON public.property_listings;
CREATE POLICY "Members read public own or review listings" ON public.property_listings FOR SELECT TO authenticated USING(status='published' OR owner_id=(select auth.uid()) OR (select public.has_role((select auth.uid()),'admin')));
CREATE FUNCTION public.review_listing(listing_id uuid,approve boolean,note text DEFAULT '') RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE owner uuid; BEGIN
 IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Reviewer access required'; END IF;
 SELECT owner_id INTO owner FROM public.property_listings WHERE id=listing_id; IF owner IS NULL THEN RAISE EXCEPTION 'Listing not found'; END IF;
 IF approve THEN INSERT INTO public.advertiser_checks(user_id,trusted) VALUES(owner,true) ON CONFLICT(user_id) DO UPDATE SET trusted=true; END IF;
 UPDATE public.property_listings SET status=CASE WHEN approve THEN 'published' ELSE 'rejected' END,review_note=left(note,1000) WHERE id=listing_id; END $$;
CREATE FUNCTION public.submit_rera(registration text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
 IF length(trim(registration))<3 OR length(registration)>100 THEN RAISE EXCEPTION 'Enter a valid registration number'; END IF;
 INSERT INTO public.advertiser_checks(user_id,rera_number,rera_status) VALUES(auth.uid(),trim(registration),'pending') ON CONFLICT(user_id) DO UPDATE SET rera_number=excluded.rera_number,rera_status='pending',review_note=''; END $$;
CREATE FUNCTION public.review_rera(advertiser_id uuid,approve boolean,note text DEFAULT '') RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Reviewer access required'; END IF;
 UPDATE public.advertiser_checks SET rera_status=CASE WHEN approve THEN 'verified' ELSE 'rejected' END,review_note=left(note,1000) WHERE user_id=advertiser_id AND rera_status='pending'; END $$;
CREATE FUNCTION public.listing_badges(listing_id uuid) RETURNS TABLE(contact_verified boolean,rera_verified boolean) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT u.email_confirmed_at IS NOT NULL OR u.phone_confirmed_at IS NOT NULL, coalesce(c.rera_status='verified',false) FROM public.property_listings p JOIN auth.users u ON u.id=p.owner_id LEFT JOIN public.advertiser_checks c ON c.user_id=p.owner_id WHERE p.id=listing_id AND p.status='published' $$;
CREATE TABLE public.enquiries (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), listing_id uuid NOT NULL REFERENCES public.property_listings(id) ON DELETE CASCADE, owner_id uuid NOT NULL REFERENCES public.profiles(id), buyer_id uuid NOT NULL REFERENCES public.profiles(id), buyer_name text NOT NULL, buyer_email text NOT NULL, buyer_phone text NOT NULL DEFAULT '', message text NOT NULL DEFAULT '', kind text NOT NULL DEFAULT 'message', status text NOT NULL DEFAULT 'new', reply text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX enquiries_owner_created ON public.enquiries(owner_id,created_at DESC); CREATE INDEX enquiries_buyer_created ON public.enquiries(buyer_id,created_at DESC); CREATE INDEX enquiries_listing ON public.enquiries(listing_id);
GRANT SELECT ON public.enquiries TO authenticated; GRANT ALL ON public.enquiries TO service_role; ALTER TABLE public.enquiries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Participants read enquiries" ON public.enquiries FOR SELECT TO authenticated USING(owner_id=(select auth.uid()) OR buyer_id=(select auth.uid()));
CREATE FUNCTION public.contact_advertiser(listing_id uuid,buyer_phone text DEFAULT '',message text DEFAULT '',reveal boolean DEFAULT false) RETURNS TABLE(enquiry_id uuid,phone text) LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE p public.property_listings; a public.profiles; uid uuid:=auth.uid(); eid uuid; email text; nm text; BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Sign in to contact this advertiser'; END IF;
 SELECT * INTO p FROM public.property_listings WHERE id=listing_id AND status='published'; IF p.id IS NULL THEN RAISE EXCEPTION 'Live listing not found'; END IF;
 IF uid=p.owner_id THEN RAISE EXCEPTION 'You cannot enquire on your own listing'; END IF;
 IF length(message)>2000 OR length(buyer_phone)>30 OR (NOT reveal AND length(trim(message))<10) THEN RAISE EXCEPTION 'Enter a message of 10 to 2000 characters'; END IF;
 PERFORM pg_advisory_xact_lock(hashtext(uid::text));
 IF (SELECT count(*) FROM public.enquiries WHERE buyer_id=uid AND created_at>now()-interval '1 hour')>=10 THEN RAISE EXCEPTION 'Enquiry limit reached. Please try later.'; END IF;
 SELECT * INTO a FROM public.profiles WHERE id=p.owner_id;
 IF reveal AND (NOT a.phone_reveal_enabled OR a.phone='') THEN RAISE EXCEPTION 'Advertiser has not enabled phone reveal'; END IF;
 SELECT u.email INTO email FROM auth.users u WHERE u.id=uid; SELECT display_name INTO nm FROM public.profiles WHERE id=uid;
 IF coalesce(nm,'')='' THEN RAISE EXCEPTION 'Save your display name in My account first'; END IF;
 INSERT INTO public.enquiries(listing_id,owner_id,buyer_id,buyer_name,buyer_email,buyer_phone,message,kind) VALUES(p.id,p.owner_id,uid,nm,coalesce(email,''),buyer_phone,trim(message),CASE WHEN reveal THEN 'phone_reveal' ELSE 'message' END) RETURNING id INTO eid;
 RETURN QUERY SELECT eid,CASE WHEN reveal THEN a.phone ELSE '' END; END $$;
CREATE FUNCTION public.reply_enquiry(enquiry_id uuid,response text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 IF auth.uid() IS NULL OR length(trim(response))<1 OR length(response)>2000 THEN RAISE EXCEPTION 'Enter a reply of up to 2000 characters'; END IF;
 UPDATE public.enquiries SET reply=trim(response),status='replied' WHERE id=enquiry_id AND owner_id=auth.uid(); IF NOT FOUND THEN RAISE EXCEPTION 'Enquiry not found'; END IF; END $$;
CREATE TABLE public.listing_reports(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),listing_id uuid NOT NULL REFERENCES public.property_listings(id) ON DELETE CASCADE,reporter_id uuid NOT NULL REFERENCES public.profiles(id),reason text NOT NULL,status text NOT NULL DEFAULT 'open',created_at timestamptz NOT NULL DEFAULT now(),UNIQUE(listing_id,reporter_id));
CREATE INDEX listing_reports_reporter ON public.listing_reports(reporter_id); CREATE INDEX listing_reports_status_created ON public.listing_reports(status,created_at DESC);
GRANT SELECT,INSERT ON public.listing_reports TO authenticated; GRANT ALL ON public.listing_reports TO service_role; ALTER TABLE public.listing_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own or review reports" ON public.listing_reports FOR SELECT TO authenticated USING(reporter_id=(select auth.uid()) OR (select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "Report public listings" ON public.listing_reports FOR INSERT TO authenticated WITH CHECK(reporter_id=(select auth.uid()) AND length(reason) BETWEEN 10 AND 1000 AND EXISTS(SELECT 1 FROM public.property_listings WHERE id=listing_id AND status='published'));
CREATE FUNCTION public.resolve_report(report_id uuid,hide_listing boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE lid uuid; BEGIN
 IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Reviewer access required'; END IF;
 SELECT listing_id INTO lid FROM public.listing_reports WHERE id=report_id; IF hide_listing THEN UPDATE public.property_listings SET status='rejected',review_note='Hidden following a listing report' WHERE id=lid; END IF;
 UPDATE public.listing_reports SET status='resolved' WHERE id=report_id; END $$;
REVOKE ALL ON FUNCTION public.review_listing(uuid,boolean,text),public.submit_rera(text),public.review_rera(uuid,boolean,text),public.contact_advertiser(uuid,text,text,boolean),public.reply_enquiry(uuid,text),public.resolve_report(uuid,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.review_listing(uuid,boolean,text),public.submit_rera(text),public.review_rera(uuid,boolean,text),public.contact_advertiser(uuid,text,text,boolean),public.reply_enquiry(uuid,text),public.resolve_report(uuid,boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.listing_badges(uuid) TO anon,authenticated;
REVOKE ALL ON FUNCTION public.enforce_listing_review() FROM PUBLIC,anon,authenticated;