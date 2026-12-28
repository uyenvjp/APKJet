// SPDX-License-Identifier: GPL-3.0-only
// The guest stores the original APK plus extracted libraries in RAM before ART/Unity start.
export function armProfile(apkBytes,nativeBytes=0,engine=''){
 const mib=1048576;
 let required=Math.ceil((apkBytes+nativeBytes)/mib)+384;
 if(engine==='Unity'||engine==='Unreal')required=Math.max(required,Math.ceil((apkBytes+nativeBytes)/mib)+768);
 const memoryMiB=[768,1024,1536,2048].find(x=>x>=required);
 if(!memoryMiB)throw Error('APK và thư viện native vượt dung lượng máy ảo 2 GiB.');
 return {memoryMiB,large:memoryMiB>768,deadlineMs:memoryMiB>768?720000:240000};
}
