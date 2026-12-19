package com.infinitycorp.resto;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.*;
class UploadTest {
 @Test void renamedExecutableAndOversizedContentAreRejectedBeforeStorage() {
  var storage=new com.infinitycorp.resto.common.StorageService("http://localhost:9000","unused","unused","private","public","http://localhost/public");
  var file=new org.springframework.mock.web.MockMultipartFile("document","id.pdf","application/pdf","MZ executable payload".getBytes());
  assertThatThrownBy(()->storage.document(java.util.UUID.randomUUID(),java.util.UUID.randomUUID(),file)).isInstanceOf(com.infinitycorp.resto.common.AppException.class);
  assertThatThrownBy(()->storage.image(java.util.UUID.randomUUID(),file)).isInstanceOf(com.infinitycorp.resto.common.AppException.class);
  var large=new org.springframework.mock.web.MockMultipartFile("image","image.jpg","image/jpeg",new byte[3*1024*1024+1]);
  assertThatThrownBy(()->storage.image(java.util.UUID.randomUUID(),large)).isInstanceOf(com.infinitycorp.resto.common.AppException.class);
 }
}
