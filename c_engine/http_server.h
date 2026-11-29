#ifndef HTTP_SERVER_H
#define HTTP_SERVER_H

#include "db.h"

#define DEFAULT_PORT 8000
#define BUFFER_SIZE 65536

void startHttpServer(DatabaseState* db, int port);

#endif /* HTTP_SERVER_H */
