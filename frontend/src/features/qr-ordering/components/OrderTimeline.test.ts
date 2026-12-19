import {describe,it,expect} from "vitest";
import type {CustomerOrder} from "@/types";
import {stepsFor} from "./OrderTimeline";
describe("order timeline truth",()=>{
 it("uses the accepted step",()=>{expect(stepsFor({status:"ACCEPTED",receivedAt:1000} as CustomerOrder).activeIndex).toBe(1);});
 it("does not invent an acceptance timestamp",()=>{expect(stepsFor({status:"PREPARING",receivedAt:1000} as CustomerOrder).steps[1].at).toBeUndefined();});
 it("marks served as the final actual step",()=>{const state=stepsFor({status:"SERVED",servedAt:8000} as CustomerOrder);expect(state.activeIndex).toBe(state.steps.length-1);expect(state.steps[state.activeIndex].at).toBe(8000);});
});
