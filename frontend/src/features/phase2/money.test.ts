import { describe,it,expect } from "vitest";
import { paise } from "./money";
describe("counter payment decimal input",()=>{
 it.each([["0.01",1],["10.10",1010],["105.5",10550],["999999.99",99999999]])("converts %s without rounding a fractional paisa",(input,expected)=>expect(paise(input)).toBe(expected));
 it.each(["0","-1","1.001","1e3","1,000","NaN","Infinity","9007199254740992"])("rejects unsafe input %s",input=>expect(()=>paise(input)).toThrow());
});
