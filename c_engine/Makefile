CC = gcc
CFLAGS = -Wall -Wextra -O2
LDFLAGS = -lws2_32
TARGET = parking_backend.exe
SRCS = main.c parking.c billing.c reports.c db.c http_server.c
OBJS = $(SRCS:.c=.o)

all: $(TARGET)

$(TARGET): $(OBJS)
	$(CC) $(CFLAGS) -o $(TARGET) $(OBJS) $(LDFLAGS)

%.o: %.c
	$(CC) $(CFLAGS) -c $< -o $@

clean:
	del /f $(OBJS) $(TARGET)

.PHONY: all clean
