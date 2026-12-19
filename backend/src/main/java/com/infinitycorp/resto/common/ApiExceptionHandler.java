package com.infinitycorp.resto.common;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;
import org.springframework.http.*;
import org.springframework.dao.OptimisticLockingFailureException;
import org.slf4j.LoggerFactory;
/** Framework binding/validation errors and application failures share ProblemDetail responses. */
@RestControllerAdvice
public class ApiExceptionHandler extends ResponseEntityExceptionHandler {
 @Override
 protected ResponseEntity<Object> handleExceptionInternal(Exception ex,Object body,HttpHeaders headers,HttpStatusCode status,org.springframework.web.context.request.WebRequest request) {
  String code=status.value()==404 ? "NOT_FOUND" : status.value()==400 ? "VALIDATION" : "HTTP_"+status.value();
  ProblemDetail pd=problem(HttpStatus.valueOf(status.value()),code,status.value()==400 ? "Validation failed" : "Request could not be completed");
  return super.handleExceptionInternal(ex,pd,headers,status,request);
 }
 @ExceptionHandler(org.springframework.dao.DataIntegrityViolationException.class)
 ProblemDetail conflict(Exception e) {return problem(HttpStatus.CONFLICT,"DATA_CONFLICT","The requested change conflicts with existing data");}
 @ExceptionHandler(AppException.class)
 ProblemDetail app(AppException e) { return problem(e.status(),e.code(),e.getMessage()); }
 @ExceptionHandler(OptimisticLockingFailureException.class)
 ProblemDetail stale(Exception e) { return problem(HttpStatus.CONFLICT,"STALE_DATA","The record changed; refresh and retry"); }
 @ExceptionHandler(Exception.class)
 ProblemDetail unexpected(Exception e) {
  LoggerFactory.getLogger(getClass()).error("Unhandled request failure; type={}",e.getClass().getSimpleName());
  return problem(HttpStatus.INTERNAL_SERVER_ERROR,"INTERNAL_ERROR","An unexpected error occurred");
 }
 public static ProblemDetail problem(HttpStatus status,String code,String message) {
  ProblemDetail pd=ProblemDetail.forStatusAndDetail(status,message); pd.setProperty("code",code); return pd;
 }
}
