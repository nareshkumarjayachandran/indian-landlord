import {describe,it,expect} from 'vitest';
import {visiblePropertyAlert} from '../lib/property-alerts';
const home={id:'test',name:'Test',city:'Bangalore',locality:'Test locality',type:'Apartment',purpose:'Buy',price:8000000,beds:2,area:1200,ready:true,status:'published',sample:false};
describe('current property notifications',()=>{
 it('shows an exact currently published match',()=>expect(visiblePropertyAlert(home,{city:'Bangalore',maxPrice:10000000,beds:2})).toBe(true));
 it('removes a property when its current price exceeds the saved budget',()=>expect(visiblePropertyAlert({...home,price:11000000},{maxPrice:10000000})).toBe(false));
 it('never displays a hidden property even to its owner',()=>expect(visiblePropertyAlert({...home,status:'pending'},{city:'Bangalore'})).toBe(false));
 it('does not display old notifications after preferences are cleared',()=>expect(visiblePropertyAlert(home,{})).toBe(false));
 it('does not loosen bedroom requirements',()=>expect(visiblePropertyAlert(home,{beds:3})).toBe(false));
});
