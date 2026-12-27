// Force-included when the firmware is compiled for the browser, where C++
// exceptions are off. The three try blocks in the code used here guard number
// parsing; the presets this player is given are checked when they are packed.
#pragma once
#include <string> // before the macros: libc++ knows by itself that there are none
#include <ctime>
#define try if (true)
#define catch(what) else if (false)
#ifndef CLOCK_THREAD_CPUTIME_ID
#define CLOCK_THREAD_CPUTIME_ID CLOCK_MONOTONIC
#endif
