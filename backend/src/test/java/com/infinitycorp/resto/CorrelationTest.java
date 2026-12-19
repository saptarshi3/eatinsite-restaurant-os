package com.infinitycorp.resto;
import com.infinitycorp.resto.common.CorrelationFilter;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.*;
import org.slf4j.MDC;
import static org.assertj.core.api.Assertions.*;
class CorrelationTest {
 @Test void safeIdsInvalidIdsExceptionsAndThreadReuse() throws Exception {
  var filter=new CorrelationFilter();
  for(String value:new String[]{"valid_123-ABC","","x".repeat(65),"secret token", "bad\r\nvalue"}) {
   var req=new MockHttpServletRequest(); req.addHeader("X-Request-Id",value); var res=new MockHttpServletResponse();
   MDC.put("rid","stale-request");
   filter.doFilter(req,res,(a,b)->assertThat(MDC.get("rid")).isEqualTo(res.getHeader("X-Request-Id")));
   assertThat(res.getHeader("X-Request-Id")).matches("[A-Za-z0-9_-]{1,64}");
   if(value.equals("valid_123-ABC")) assertThat(res.getHeader("X-Request-Id")).isEqualTo(value);
   else assertThat(res.getHeader("X-Request-Id")).isNotEqualTo(value);
   assertThat(MDC.get("rid")).isNull();
  }
  assertThatThrownBy(()->filter.doFilter(new MockHttpServletRequest(),new MockHttpServletResponse(),(a,b)->{throw new jakarta.servlet.ServletException("private");})).isInstanceOf(jakarta.servlet.ServletException.class);
  assertThat(MDC.get("rid")).isNull();
 }
}
