INSTRUCTIONS : 

$env:SPRING_PROFILES_ACTIVE="dev"
$env:SPRING_DATASOURCE_PASSWORD="abhinavsql"  
.\mvnw.cmd spring-boot:run



sc query MySQL
net start MySQL80