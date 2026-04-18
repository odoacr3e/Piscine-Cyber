#!/bin/bash

# vars
ac=$#
av=($@)
recursive=false
lim=1
path="./data"

# parsing params
for (( i = 0; i < $ac-1; i++ )) ; do
	if [[ ${av[$i]} == "-r" ]]; then
		recursive=true
	fi 
	if [[ ${av[$i]} == "-l" && -z "${av[$i+1]//[0-9]/}" ]]; then
		lim=${av[$i+1]}
		(( i++ ))
	fi
	if [[ ${av[$i]} == "-p" && -n ${av[$i+1]} ]]; then
		path=${av[$i+1]}
		(( i++ ))
	fi
done

#  check url
URL=${av[$i]}
if [[ ! -n $URL ]]; then
	echo "No URL found in passed parameters"
	exit 1
fi

#| grep -oP '(?<=href=")[^"]*' | grep -E '/$|\.png$|\.jpeg$|\.jpg$|\.gif$|\.bmp$'

curl -sL $URL 
if [[ $? != 0 ]]; then
	echo "Incorrect URL passed as parameter"
	exit 1
fi

if [[ -d $path ]]; then
	rm -rf $path
	mkdir -p $path
fi


# $1 = livello
# $2 = cartella/file
checkDirs() {
	if [[ $1 == 0 ]]; then
		return 
	fi
	local base=$(echo $2 | grep -oP 'https?://[^/]+')
	local arr=($(google-chrome --headless --dump-dom --no-sandbox --virtual-time-budget=10000 "$2" 2>/dev/null | grep -oP '(?<=href=")[^"]*' | grep -E '/$|\.png$|\.jpeg$|\.jpg$|\.gif$|\.bmp$'))
	local i
	for (( i = 0; i < ${#arr[@]}; i++ )); do
		local url=${arr[$i]}
		mkdir -p $path${url#$2}
		if [[ $url != http* ]]; then
			url="$base$url"
		fi
		if [[ $url == */ ]]; then
			checkDirs $(( $1 - 1 )) $url
		else
			echo "Tento download: $url"
			content_type=$(curl -sL -H "User-Agent: Mozilla/5.0" -I "$url" | grep -i "content-type")
			echo "Content-type: $content_type"
			if [[ $content_type != *"html"* ]]; then
				echo "Scarico: $path$(basename $url)"
				curl -sL -H "User-Agent: Mozilla/5.0" -o "$path$(basename $url)" "$url"
			else
				echo "Skippato perche html"
			fi
		fi
	done
}


checkDirs $lim $URL


# echo $lim $recursive $path $URL