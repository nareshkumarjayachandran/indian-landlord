import { describe,it,expect } from 'vitest';
import { BOOST_PRICE_INR,BOOST_DURATION_DAYS,contactSchema,enquirySchema } from '@/lib/marketplace-rules';
describe('Marketplace operating rules',()=>{
 it('prices featured boosts at INR 999 for 30 days',()=>{expect(BOOST_PRICE_INR).toBe(999);expect(BOOST_DURATION_DAYS).toBe(30)});
 it('does not allow phone reveal without a contact number',()=>{expect(contactSchema.safeParse({phone:'',phone_reveal_enabled:true}).success).toBe(false)});
 it('allows opting out of phone reveal',()=>{expect(contactSchema.safeParse({phone:'',phone_reveal_enabled:false}).success).toBe(true)});
 it('accepts a phone number when sharing is enabled',()=>{expect(contactSchema.safeParse({phone:'+91 98765 43210',phone_reveal_enabled:true}).success).toBe(true)});
 it('requires a meaningful enquiry message',()=>{expect(enquirySchema.safeParse({message:'Visit?',buyer_phone:''}).success).toBe(false);expect(enquirySchema.safeParse({message:'I would like to arrange a viewing.',buyer_phone:''}).success).toBe(true)});
});
