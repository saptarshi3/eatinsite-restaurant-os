package com.infinitycorp.resto;
import com.infinitycorp.resto.common.*;
import org.junit.jupiter.api.Test;
import org.springframework.web.bind.annotation.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
class ErrorContractTest {
 @RestController static class Probe {
  @GetMapping("/parameter") String parameter(@RequestParam("count") int count) { return "ok"; }
  record Input(@jakarta.validation.constraints.NotBlank String name) {}
  @PostMapping("/body") String body(@jakarta.validation.Valid @RequestBody Input input) { return "ok"; }
  @GetMapping("/fail") String fail() { throw new RuntimeException("sensitive-sql-secret"); }
  @GetMapping("/missing") String missing() { throw AppException.notFound("Record"); }
 }
 @Test void errorsAreJsonAndDoNotExposeInternals() throws Exception {
  var http=org.springframework.test.web.servlet.setup.MockMvcBuilders.standaloneSetup(new Probe()).setControllerAdvice(new ApiExceptionHandler()).build();
  http.perform(get("/fail")).andExpect(status().isInternalServerError()).andExpect(jsonPath("code").value("INTERNAL_ERROR")).andExpect(content().string(org.hamcrest.Matchers.not(org.hamcrest.Matchers.containsString("sensitive-sql-secret"))));
  http.perform(get("/missing")).andExpect(status().isNotFound()).andExpect(jsonPath("code").value("NOT_FOUND"));
  http.perform(get("/parameter").param("count","sensitive-sql-secret")).andExpect(status().isBadRequest()).andExpect(jsonPath("code").value("VALIDATION")).andExpect(content().string(org.hamcrest.Matchers.not(org.hamcrest.Matchers.containsString("sensitive-sql-secret"))));
  for(String body:new String[]{"{", "{}"}) http.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/body").contentType("application/json").content(body)).andExpect(status().isBadRequest()).andExpect(jsonPath("code").value("VALIDATION"));
  http.perform(get("/unknown")).andExpect(status().isNotFound()).andExpect(content().contentTypeCompatibleWith("application/problem+json"));
 }
}
