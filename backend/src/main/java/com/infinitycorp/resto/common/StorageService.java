package com.infinitycorp.resto.common;
import org.springframework.stereotype.Service;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.multipart.MultipartFile;
import software.amazon.awssdk.services.s3.*;
import software.amazon.awssdk.services.s3.model.*;
import software.amazon.awssdk.services.s3.presigner.*;
import software.amazon.awssdk.services.s3.presigner.model.*;
import software.amazon.awssdk.auth.credentials.*;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.core.sync.RequestBody;
import java.net.URI;
import java.time.Duration;
import java.util.*;
@Service
public class StorageService {
 public record Stored(String key,String contentType) {}
 private final S3Client s3;private final S3Presigner signer;private final String privateBucket,publicBucket,publicBase;
 public StorageService(@Value("${S3_ENDPOINT:http://localhost:9000}") String endpoint,@Value("${RUSTFS_ACCESS_KEY:}") String key,@Value("${RUSTFS_SECRET_KEY:}") String secret,@Value("${S3_PRIVATE_BUCKET:resto-private}") String privateBucket,@Value("${S3_PUBLIC_BUCKET:resto-public}") String publicBucket,@Value("${S3_PUBLIC_BASE_URL:http://localhost:9000/resto-public}") String publicBase) {
  var creds=StaticCredentialsProvider.create(AwsBasicCredentials.create(key.isBlank()?"unconfigured":key,secret.isBlank()?"unconfigured":secret));
  s3=S3Client.builder().endpointOverride(URI.create(endpoint)).region(Region.US_EAST_1).credentialsProvider(creds).forcePathStyle(true).build();
  signer=S3Presigner.builder().endpointOverride(URI.create(endpoint)).region(Region.US_EAST_1).credentialsProvider(creds).serviceConfiguration(S3Configuration.builder().pathStyleAccessEnabled(true).build()).build();
  this.privateBucket=privateBucket;this.publicBucket=publicBucket;this.publicBase=publicBase;
 }
 public Stored document(UUID restaurant,UUID staff,MultipartFile file) {
  byte[] bytes=read(file,5*1024*1024);String mime=new org.apache.tika.Tika().detect(bytes);
  if(!Set.of("application/pdf","image/jpeg","image/png").contains(mime))throw invalid();
  String key="staff-docs/"+restaurant+"/"+staff+"/"+UUID.randomUUID();
  s3.putObject(PutObjectRequest.builder().bucket(privateBucket).key(key).contentType(mime).serverSideEncryption(ServerSideEncryption.AES256).build(),RequestBody.fromBytes(bytes));
  return new Stored(key,mime);
 }
 public String privateLink(String key) { return signer.presignGetObject(GetObjectPresignRequest.builder().signatureDuration(Duration.ofMinutes(5)).getObjectRequest(b->b.bucket(privateBucket).key(key)).build()).url().toString(); }
 public String image(UUID restaurant,MultipartFile file) {
  byte[] bytes=read(file,3*1024*1024);String mime=new org.apache.tika.Tika().detect(bytes);
  if(!Set.of("image/jpeg","image/png","image/webp").contains(mime))throw invalid();
  try(var stream=javax.imageio.ImageIO.createImageInputStream(new java.io.ByteArrayInputStream(bytes))) {
   var readers=javax.imageio.ImageIO.getImageReaders(stream);if(!readers.hasNext())throw invalid();var reader=readers.next();
   try {
    reader.setInput(stream);int w=reader.getWidth(0),h=reader.getHeight(0);if((long)w*h>40000000L || w<=0 || h<=0)throw invalid();
    var source=reader.read(0);int width=Math.min(1200,w),height=Math.max(1,(int)((long)h*width/w));
    var clean=new java.awt.image.BufferedImage(width,height,java.awt.image.BufferedImage.TYPE_INT_RGB);var graphics=clean.createGraphics();
    try {graphics.setColor(java.awt.Color.WHITE);graphics.fillRect(0,0,width,height);graphics.drawImage(source,0,0,width,height,null);} finally {graphics.dispose();}
    var output=new java.io.ByteArrayOutputStream();javax.imageio.ImageIO.write(clean,"jpg",output);
    String key="menu/"+restaurant+"/"+UUID.randomUUID()+".jpg";
    s3.putObject(PutObjectRequest.builder().bucket(publicBucket).key(key).contentType("image/jpeg").build(),RequestBody.fromBytes(output.toByteArray()));return key;
   } finally {reader.dispose();}
  } catch(java.io.IOException e) {throw invalid();}
 }
 public String imageUrl(String key) {return key==null?null:publicBase+"/"+key;}
 private byte[] read(MultipartFile f,int max) {if(f==null || f.isEmpty() || f.getSize()>max)throw invalid();try{return f.getBytes();}catch(java.io.IOException e){throw invalid();}}
 private AppException invalid() {return new AppException(org.springframework.http.HttpStatus.BAD_REQUEST,"INVALID_FILE","Invalid or oversized file");}
}
