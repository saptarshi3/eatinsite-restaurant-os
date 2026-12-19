package com.infinitycorp.resto.common;
import java.nio.file.*;
import java.nio.file.attribute.*;
import java.util.*;
public final class PrivateArtifacts {
 private PrivateArtifacts() {}
 public static void write(String kind,String contents) {
  try {
   Path directory=Path.of(".private-delivery",kind);Files.createDirectories(directory);
   Path file=Files.createTempFile(directory,"delivery-",".txt");
   var acl=Files.getFileAttributeView(file,AclFileAttributeView.class);
   if(acl!=null)acl.setAcl(List.of(AclEntry.newBuilder().setType(AclEntryType.ALLOW).setPrincipal(Files.getOwner(file)).setPermissions(EnumSet.allOf(AclEntryPermission.class)).build()));
   else Files.setPosixFilePermissions(file,PosixFilePermissions.fromString("rw-------"));
   Files.writeString(file,contents);
  } catch(java.io.IOException e) {throw new IllegalStateException("Private delivery unavailable");}
 }
}
